# Backend commands run in the containers, frontend ones with the host's Node.
# On Windows, run make from Git Bash: the recipes need bash, grep and cp.
# Arguments are passed as variables (make artisan c="route:list"): Make reads
# anything after the target as more targets.

SHELL := bash
.DEFAULT_GOAL := help
.PHONY: help doctor setup urls start up down down-v build restart ps logs shell \
        artisan composer vendor migrate fresh reset tinker routes clear psql test-db db-dump db-restore reference-data free-exercise-db exercises-import exercises-extra exercises-correct photos-private exercises-thumbnails exercises-translate plans-demo \
        node-version dev phone fe-install fe-build fe-preview \
        test pint pint-check lint lint-fix typecheck fe-test fix check audit github-check toc toc-check \
        branch sync push merge

DC      := docker compose
ARTISAN := $(DC) exec backend php artisan
# Photo conversions run at once rather than queued, for commands that add many
# photos: `queue:listen` boots Laravel for every job
ARTISAN_NOW := $(DC) exec -e QUEUE_CONVERSIONS_BY_DEFAULT=false backend php artisan
# npm runs from inside frontend/, not with --prefix: on Windows a terminal
# opened on a lower-case drive (d:\) would start Vitest from d:\ while paths
# inside frontend/ resolve to D:\, and two copies of Vitest fail every test
NPM     := cd frontend && npm
BRANCH  := $(shell git branch --show-current)

# Asks before deleting data, and stops on anything but yes; yes=1 answers for
# the user. With no terminal to answer, read finds nothing: no.
define confirm
	@if [ -z "$(yes)" ]; then \
		echo "$(1)"; \
		read -r -p "Continue? [y/N] " answer; \
		case "$$answer" in [yY]*) ;; *) echo "Nothing deleted."; exit 1 ;; esac; \
	fi
endef

FRESH_WARNING := This deletes every row of the development database and every photo uploaded (backend/storage/app/public), then seeds the database again. make db-dump first keeps a copy of the database; the photos have none.
RESET_WARNING := $(FRESH_WARNING) Then the exercise library is imported again with its photos, which takes a few minutes.

help: ## Show this list
	@echo "AtleoPlan - available commands:"
	@grep -hE '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

# --- First run and status -------------------------------------------------------

doctor: ## Check this computer and clone (Docker, disk, Node, npm cache, Git identity, ports…) and print the fixes
	node scripts/doctor.mjs

# The order matters on a new clone:
# - backend/.env comes first: without it Laravel believes it is in production
#   and `migrate` stops to ask for confirmation.
# - Composer runs before the stack starts: without vendor/ the queue worker
#   crashes and keeps restarting until the packages arrive.
# - The key is generated only when empty: replacing it would invalidate
#   existing sessions. grep -q prints nothing: the file holds secrets.
# - `--wait` names the services the next steps need: on the queue worker,
#   whose healthcheck is disabled, Compose fails with "no healthcheck
#   configured".
# - Muscles and equipment come right after the migrations: the app and the
#   exercise import both need them.
setup: node-version ## New clone, or after a pull: Git hook, backend/.env and its key, image, packages, containers, test database, migrations, muscles and equipment
	git config core.hooksPath .githooks
	test -f backend/.env || cp backend/.env.example backend/.env
	$(DC) build
	$(DC) run --rm backend composer install
	grep -q '^APP_KEY=.' backend/.env || $(DC) run --rm backend php artisan key:generate
	$(DC) up -d
	$(DC) up -d --wait backend postgres
	$(NPM) install
	$(MAKE) --no-print-directory test-db
	$(ARTISAN) migrate
	$(MAKE) --no-print-directory reference-data
	$(ARTISAN) storage:link
	@echo ""
	@echo "✔ Ready. Admin: http://localhost:8500/admin · React: make dev (http://localhost:5673)"
	@echo "  Git identity: docs/start/S1-setup.md S1.3 · then: make doctor"

urls: ## The local addresses
	@echo "Laravel API      http://localhost:8500/api/health"
	@echo "Filament admin   http://localhost:8500/admin"
	@echo "React (make dev) http://localhost:5673"
	@echo "Mailpit          http://localhost:8525"
	@echo "Postgres         localhost:5932  (user, password, database: atleoplan)"

# --- Docker stack ---------------------------------------------------------------

start: up dev ## Start everything: the Docker stack, then the React dev server (Ctrl+C stops React only)

up: ## Start backend, worker, Postgres and Mailpit
	$(DC) up -d

down: ## Stop everything (data is kept)
	$(DC) down

down-v: ## Stop everything and DELETE the database (and the Composer packages: make setup after)
	$(DC) down -v

build: ## Rebuild the backend image (after changing Dockerfile or docker/php/dev.ini)
	$(DC) build
	$(DC) up -d

restart: ## Restart the queue worker (e.g. after changing a job)
	$(DC) restart queue

ps: ## What is running, and on which ports
	$(DC) ps

logs: ## Follow the logs: make logs (backend) or make logs s=queue
	$(DC) logs -f $(or $(s),backend)

shell: ## A bash shell in the backend container
	$(DC) exec backend bash

# --- Laravel ------------------------------------------------------------------

artisan: ## Any artisan command: make artisan c="route:list"
	@test -n "$(c)" || { echo 'Usage: make artisan c="<command>"'; exit 1; }
	$(ARTISAN) $(c)

composer: ## Any Composer command: make composer c="require vendor/package"
	@test -n "$(c)" || { echo 'Usage: make composer c="<command>"'; exit 1; }
	$(DC) exec backend composer $(c)

# backend/vendor/ is the editor's copy of the `vendor` volume, refreshed by
# Composer after every change; only what differs is copied.
vendor: ## Copy the Composer packages to backend/vendor/ for the editor (Composer does it after every change)
	$(DC) exec backend sync-vendor

migrate: ## Run the new migrations
	$(ARTISAN) migrate

# The photos go with their rows: left behind, the next photos would reuse
# their ids, and so their folders. media-library:clean deletes every folder
# of a disk that no media row owns, which after migrate:fresh is all of them;
# neither disk holds anything else. With no rows it knows of no disk but
# `public`, so the private one, of the users' own photos, is named.
fresh: ## Empty the development database and its photos, then seed it: demo and test accounts, muscles, equipment (asks first; yes=1 skips the question)
	$(call confirm,$(FRESH_WARNING))
	$(ARTISAN) migrate:fresh --seed
	$(ARTISAN) media-library:clean --skip-conversions --quiet
	$(ARTISAN) media-library:clean '' '' private_media --skip-conversions --quiet
	@echo "✔ Database seeded, photos removed. The library: make exercises-import"

reset: ## As a new clone: fresh, then the exercise library imported again with its photos (asks first; yes=1 skips the question)
	$(call confirm,$(RESET_WARNING))
	$(MAKE) --no-print-directory fresh yes=1
	$(MAKE) --no-print-directory exercises-import
	@echo "✔ Reset. Example plans for the demo and test accounts: make plans-demo"

tinker: ## Interactive PHP console of the app
	$(ARTISAN) tinker

routes: ## List the routes
	$(ARTISAN) route:list

clear: ## Clear Laravel's caches (config, routes, views, events): when a change seems ignored
	$(ARTISAN) optimize:clear

# --- Database -------------------------------------------------------------------

psql: ## SQL console on the development database
	$(DC) exec postgres psql -U atleoplan

test-db: ## Create the test database atleoplan_test if missing
	@$(DC) exec -T postgres psql -U atleoplan -tAc "select 1 from pg_database where datname = 'atleoplan_test'" | grep -q 1 \
		&& echo "✔ atleoplan_test already exists" \
		|| $(DC) exec -T postgres psql -U atleoplan -c "CREATE DATABASE atleoplan_test OWNER atleoplan;"

db-dump: ## Save the development database to backups/atleoplan-<date>.sql (e.g. before make fresh)
	@mkdir -p backups
	$(DC) exec -T postgres pg_dump -U atleoplan --clean --if-exists atleoplan > backups/atleoplan-$$(date +%Y%m%d-%H%M%S).sql
	@ls -t backups/*.sql | head -1

db-restore: ## Replace the development database with a dump: make db-restore f=backups/<file>.sql
	@test -f "$(f)" || { echo 'Usage: make db-restore f=backups/<file>.sql'; exit 1; }
	$(DC) exec -T postgres psql -U atleoplan -q -v ON_ERROR_STOP=1 atleoplan < $(f) > /dev/null
	@echo "✔ Restored $(f)"

# The public exercise library. The dataset is downloaded into
# backend/storage/app/, which Git ignores, at a commit chosen by hand: what its
# repository holds later is not imported until someone has read it and raised
# FREE_EXERCISE_DB_COMMIT. A fetch by hash cannot bring other content. The
# translation runs last and keeps the languages an exercise already has, so it
# never undoes a manual correction.
FREE_EXERCISE_DB := backend/storage/app/free-exercise-db
FREE_EXERCISE_DB_COMMIT := f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5

# The seeders upsert, so setup and exercises-import run this every time.
reference-data: ## Muscles and equipment, the lists the library points to; safe to run again
	$(ARTISAN) db:seed --class=MuscleSeeder
	$(ARTISAN) db:seed --class=EquipmentSeeder

# The dataset at FREE_EXERCISE_DB_COMMIT: downloaded the first time, moved to it
# when the commit is raised, left alone otherwise. Only a .git inside the folder
# counts: without one, `git -C` would read this repository's HEAD.
free-exercise-db:
	@if [ ! -d $(FREE_EXERCISE_DB)/.git ] || [ "$$(git -C $(FREE_EXERCISE_DB) rev-parse HEAD)" != "$(FREE_EXERCISE_DB_COMMIT)" ]; then \
		echo "Downloading free-exercise-db at $(FREE_EXERCISE_DB_COMMIT)..."; \
		{ [ -d $(FREE_EXERCISE_DB)/.git ] || git init -q $(FREE_EXERCISE_DB); } \
		&& git -C $(FREE_EXERCISE_DB) fetch -q --depth 1 https://github.com/yuhonas/free-exercise-db.git $(FREE_EXERCISE_DB_COMMIT) \
		&& git -C $(FREE_EXERCISE_DB) -c advice.detachedHead=false checkout -q --force FETCH_HEAD; \
	fi

exercises-import: free-exercise-db ## Fill the public exercise library from free-exercise-db (downloads it the first time) and the extra exercises, then translate it: make exercises-import o="--limit=5"
	$(MAKE) --no-print-directory reference-data
	$(ARTISAN_NOW) exercises:import $(o)
	$(ARTISAN) exercises:correct-logging-types
	$(ARTISAN) exercises:import-extra
	$(ARTISAN) exercises:translate

# The project's own exercises, those free-exercise-db lacks. Included in
# exercises-import.
exercises-extra: ## Add the extra exercises (calisthenics) to the library, then translate them; safe to run again
	$(MAKE) --no-print-directory reference-data
	$(ARTISAN) exercises:import-extra
	$(ARTISAN) exercises:translate

# Included in exercises-import. Only exercises still on the guess change; the
# reps of their sets in plans and workouts become seconds.
exercises-correct: ## Correct the logging types the import guessed wrong (Plank as time); safe to run again
	$(ARTISAN) exercises:correct-logging-types

# Once, for a database whose users' photos were uploaded before they were
# private; new ones are private already.
photos-private: ## Move the photos of users' own exercises off the public disk; safe to run again
	$(ARTISAN) exercises:private-photos

exercises-thumbnails: ## Make the missing small and large copies of the exercises' photos; safe to run again
	$(ARTISAN_NOW) media-library:regenerate --only-missing

exercises-translate: ## Translate the imported exercises into it, es, de; options in o="…": make exercises-translate o="--locale=it --force"
	$(ARTISAN) exercises:translate $(o)

# Development only; needs the library imported first.
plans-demo: ## Give every user with no plans two example plans and weeks of workouts with them (after exercises-import)
	$(ARTISAN) db:seed --class=DemoPlanSeeder

# --- Frontend -----------------------------------------------------------------

# Every npm target runs on the Node of .nvmrc: another npm rewrites the
# lockfile (an older one drops the libc fields of the platform packages)
node-version:
	@want=$$(tr -d '\r\n' < .nvmrc); have=$$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null); \
	[ "$$have" = "$$want" ] || { echo "✖ Node $${have:-not found}, the project wants $$want (.nvmrc): nvm use $$want" >&2; exit 1; }

dev: node-version ## Start the React dev server (http://localhost:5673)
	$(NPM) run dev

# The adb on the PATH, or the copy unzipped into the home folder
ADB := $(shell command -v adb 2>/dev/null || echo "$(HOME)/platform-tools/adb")

phone: ## Android phone on USB: its own localhost:5673 opens this computer's dev app
	@"$(ADB)" devices -l
	@"$(ADB)" reverse tcp:5673 tcp:5673 >/dev/null && echo "✔ On the phone, in Chrome: http://localhost:5673 (until the cable is unplugged)"

fe-install: node-version ## Install the frontend's npm packages
	$(NPM) install

fe-build: node-version ## Production build of the React app
	$(NPM) run build

fe-preview: fe-build ## The production build, service worker included, at http://localhost:4673
	$(NPM) run preview

# --- Quality and tests --------------------------------------------------------

test: ## Backend tests (Pest, on atleoplan_test); only some: make test f=TestDatabase
	$(ARTISAN) test $(if $(f),--filter=$(f))

pint: ## Format the PHP code
	$(DC) exec backend vendor/bin/pint

pint-check: ## Check the PHP format without changing files
	$(DC) exec backend vendor/bin/pint --test

lint: node-version ## ESLint on the frontend
	$(NPM) run lint

lint-fix: node-version ## ESLint with automatic fixes
	$(NPM) run lint -- --fix

typecheck: node-version ## TypeScript check of the frontend
	$(NPM) run typecheck

fe-test: node-version ## Frontend tests (Vitest); npm run test:watch, in frontend/, reruns them on save
	$(NPM) test

fix: pint lint-fix ## Fix what can be fixed automatically: PHP format and ESLint

check: node-version pint-check test lint typecheck fe-test toc-check ## Everything before a merge (needs the stack up)

# --- Docs ---------------------------------------------------------------------

toc: ## Rebuild the contents list at the top of every doc, after changing a heading
	node scripts/docs-toc.mjs

toc-check: ## Fail if a doc's contents list is out of date (part of make check)
	node scripts/docs-toc.mjs --check

# "-": the second audit runs even when the first finds something. npm's leaves
# out the advisories reviewed in frontend/package.json (auditIgnore).
audit: ## Known vulnerabilities in the Composer and npm packages (report only, changes nothing)
	-$(DC) exec backend composer audit
	-node scripts/npm-audit.mjs

github-check: ## The repository's settings on GitHub and its last runs, against the ones decided (read-only, needs gh)
	node scripts/github-check.mjs

# --- Git ----------------------------------------------------------------------

branch: ## New branch from an up-to-date main: make branch name=feat/plan-editor
	@test -n "$(name)" || { echo 'Usage: make branch name=feat/<short-name>'; exit 1; }
	git switch main
	git pull --ff-only origin main
	git switch -c $(name)

sync: ## Go to main and bring it up to date with GitHub (and forget deleted branches)
	git switch main
	git pull --ff-only origin main
	git fetch --prune origin

push: ## Push the current branch to GitHub (sets the upstream the first time)
	git push -u origin $(BRANCH)

# Make treats anything starting with "--" as one of its own options, so the
# script's flags are variables instead (yes=1 → --yes, checks=0 → --no-checks).
merge: ## make check, open a pull request, have GitHub merge it into main once CI passes, delete the branch (asks first; yes=1 skips the question, checks=0 the checks)
	node scripts/merge-main.mjs $(if $(yes),--yes) $(if $(filter 0,$(checks)),--no-checks)
