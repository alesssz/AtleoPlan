# Backlog

Work that is known and waiting: features, interface, backend and data changes, tooling, docs. One entry per point, each small enough to be picked up and finished on its own, with what is missing, the options and the one recommended.

This page is not a numbered section of the docs: it changes all the time, and it empties as work gets done.

## Contents

- [How this page works](#how-this-page-works)
  - [Template](#template)
- [Road to the MVP](#road-to-the-mvp)
- [OPS](#ops)
  - [OPS-2 Check that the AtleoPlan name is free](#ops-2-check-that-the-atleoplan-name-is-free)
  - [OPS-3 Deploy to the free server](#ops-3-deploy-to-the-free-server)
  - [OPS-6 Drop the glob override](#ops-6-drop-the-glob-override)
- [FEAT](#feat)
  - [FEAT-3 Workout mode and Home](#feat-3-workout-mode-and-home)
  - [FEAT-8 Write a plan in a spreadsheet, and import it](#feat-8-write-a-plan-in-a-spreadsheet-and-import-it)
  - [FEAT-11 Videos of an exercise](#feat-11-videos-of-an-exercise)
- [FE](#fe)
  - [FE-7 Each logging type's rules are written in several places](#fe-7-each-logging-types-rules-are-written-in-several-places)
  - [FE-8 Shared helpers live in the plans folder, and set rules are repeated](#fe-8-shared-helpers-live-in-the-plans-folder-and-set-rules-are-repeated)
  - [FE-9 The account's defaults are scattered, the signed-in user typed as maybe missing](#fe-9-the-accounts-defaults-are-scattered-the-signed-in-user-typed-as-maybe-missing)
  - [FE-10 The api modules follow different patterns](#fe-10-the-api-modules-follow-different-patterns)
  - [FE-11 One per-user store in localStorage, written twice](#fe-11-one-per-user-store-in-localstorage-written-twice)
  - [FE-12 Dead code, and C1 behind the code](#fe-12-dead-code-and-c1-behind-the-code)
  - [FE-13 Workout mode's screen, the editor's props, summary and history](#fe-13-workout-modes-screen-the-editors-props-summary-and-history)
- [BE](#be)
  - [BE-14 Logging types and record kinds as loose strings](#be-14-logging-types-and-record-kinds-as-loose-strings)
  - [BE-15 Progress's queries in the controller](#be-15-progresss-queries-in-the-controller)
  - [BE-16 The admin panel allows longer texts than a plan file accepts](#be-16-the-admin-panel-allows-longer-texts-than-a-plan-file-accepts)
  - [BE-17 Small query helpers and checks written by hand](#be-17-small-query-helpers-and-checks-written-by-hand)

## How this page works

- **One point, one branch** ([P1.1](P1-conventions.md#p11-git)); several small points may share one.
- **Done means deleted.** The branch that does a point removes its entry in the same commit. What the change did is told by the commit and by the section it touched, not here.
- **IDs are never reused.** Each entry has an area prefix and a number (`UI-5`, `BE-2`), kept for good. Each area counts on its own; the next number is one above the highest ever used in that area (`git log -S "UI-" -- docs/project/backlog.md` finds deleted ones).
- **Areas:** `UI` interface, `FEAT` features, `FE` the frontend's code, `BE` server, `DATA` database, `OPS` tooling, CI, deployment, `SEC` security, `DOCS` documentation. They appear with their first entry and go when they empty.
- **Priority:** high (in the way), medium (worse than it should be), low (polish).

### Template

```markdown
### UI-n Short statement of the problem

**Priority:** high | medium | low · **Kind:** e.g. missing feature, phones · **Found:** YYYY-MM-DD

**What is missing.** What, where it shows, how to see it, and why it matters.

**Where.** Files and parts of them.

**Options.**
- A) …
- B) …

**Recommended.** Which option, why, and how to check it is done.
```

---

## Road to the MVP

Phase 1 ([D1.8](../design/D1-ui.md#d18-release-phases-and-open-questions)) is built: the exercise library, sign-in (Google included), the admin panel, the plans, workout mode, Home, the summary and history, and offline the app, its screens already seen, the workouts and the preferences; the tables are in [D3. Data model](../design/D3-data-model.md). What remains of working offline is postponed: [FEAT-3](#feat-3-workout-mode-and-home).

Phase 2: [FEAT-11](#feat-11-videos-of-an-exercise).

Before deploying: the security settings among [OPS-3](#ops-3-deploy-to-the-free-server)'s steps.

Code clean-up, a branch between features, in this order: [BE-16](#be-16-the-admin-panel-allows-longer-texts-than-a-plan-file-accepts), [FE-7](#fe-7-each-logging-types-rules-are-written-in-several-places) with [BE-14](#be-14-logging-types-and-record-kinds-as-loose-strings), [FE-8](#fe-8-shared-helpers-live-in-the-plans-folder-and-set-rules-are-repeated), [FE-9](#fe-9-the-accounts-defaults-are-scattered-the-signed-in-user-typed-as-maybe-missing), [FE-10](#fe-10-the-api-modules-follow-different-patterns), [BE-15](#be-15-progresss-queries-in-the-controller), [FE-11](#fe-11-one-per-user-store-in-localstorage-written-twice), [FE-12](#fe-12-dead-code-and-c1-behind-the-code), [BE-17](#be-17-small-query-helpers-and-checks-written-by-hand); [FE-13](#fe-13-workout-modes-screen-the-editors-props-summary-and-history) when a feature touches those screens.

## OPS

### OPS-2 Check that the AtleoPlan name is free

**Priority:** medium · **Kind:** naming · **Found:** 2026-11-05

**What is missing.** The name ([D2.1](../design/D2-decisions.md#d21-name)) has not been checked against domains (`.app`, `.com`), App Store, Play Store and EU trademarks (EUIPO).

**Recommended.** Check before buying a domain or opening store accounts; DuckDNS needs no check.

### OPS-3 Deploy to the free server

**Priority:** low · **Kind:** deployment, postponed · **Found:** 2026-11-05

**What is missing.** The app runs only locally. Deployment is postponed until the app is worth putting online; the target setup is in [D2.6](../design/D2-decisions.md#d26-hosting).

**Steps.**
- Check the free tiers again (Oracle, DuckDNS): they change often.
- Create the Oracle Always Free account (home region Milan or Frankfurt) and an ARM VM with Ubuntu 24.04.
- Open ports 80 and 443, both in the Oracle console and in the VM's `iptables`.
- Install Docker, point `atleoplan.duckdns.org` at the VM, start the production Compose.
- Set up backups of the database and of the media on the server's disk, both disks: the library's and the users' own ([D2.5](../design/D2-decisions.md#d25-photos-and-videos)).
- A reset for production, as `make fresh` is locally (the database emptied, the media disk with it, since one without the other is broken), behind a stronger guard: the project's name typed, `APP_ENV=production` checked, a dump of the database and an archive of the media disk taken first; run on the server.
- Security settings, none of which development needs:
  - Laravel trusts Caddy as its proxy (`trustProxies()` in `bootstrap/app.php`, with the forwarded address, scheme and host) and only the production host (`trustHosts()`): otherwise every request comes from Caddy's address, so five wrong passwords lock anyone out of signing in, 30 requests a minute to the sign-in routes stop everybody's ([C2.7.4](../concepts/C2-backend.md#c274-slowing-down-password-guessing)), and one person locks every admin out of the panel's login.
  - `SESSION_SECURE_COOKIE=true`, `APP_DEBUG=false`, `LOG_LEVEL` above `debug`.
  - Headers from Caddy: HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` (not `no-referrer`: Sanctum knows a private photo's `<img>` by its `Referer`, [C2.5.9](../concepts/C2-backend.md#c259-the-photos-of-an-exercise)), and a CSP with `frame-ancestors 'none'` (the inline theme script of `index.html` allowed by its hash); `/storage` with `Content-Security-Policy: default-src 'none'; sandbox`.
  - A cap on request bodies (Caddy's `request_body`), well under PHP's `post_max_size`: a little over the largest upload, a 10 MB photo, until videos come ([C2.5.10](../concepts/C2-backend.md#c2510-rate-limits)).
  - A production stage of the Docker image running as a user other than root, without git and Composer.
- Caddy forwards `/api`, `/sanctum`, `/storage` and `/auth/` to Laravel, as Vite does in development; Google's client gets the production return address, and the app is published ([S1.11.6](../start/S1-setup.md#s1116-later-when-deploying)).
- Write the deployment section of the docs ([P1.3](P1-conventions.md#p13-documentation)).

**Recommended.** Keep the local stack close to the production one (same Docker images, Postgres rather than SQLite), so that deploying is a configuration step and not a rewrite.

### OPS-6 Drop the glob override

**Priority:** low · **Kind:** dependencies · **Found:** 2026-11-17

**What is missing.** `frontend/package.json` forces `workbox-build`'s `glob` to 14 ([H3.7.1](../how-to/H3-frontend.md#h371-a-vulnerable-package-deep-in-the-tree-overrides)): its own range, `^11.0.1`, has two advisories (GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g) and brings `minimatch` 10, which has two more (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4); 14 fixes all four. Build time only, but a version `workbox-build` was not tested with.

**Checked on 2026-12-15.** `workbox-build` 7.4.1, the latest, still asks for `^11.0.1`, and `vite-plugin-pwa` 2.0.0 for `workbox-build` `^7.4.1`; `glob` 11.1.0, the last 11, is not fixed. Without the override `npm audit` finds the four, and its only fix (`--force`) takes `vite-plugin-pwa` back to 1.1.0.

**Recommended.** When `workbox-build` (through `vite-plugin-pwa`) accepts `glob` 14, remove the override and the `"//"` note, `npm install`, `npm ls glob minimatch`, then `make fe-build` must still list the precached files; in a `chore/…` branch with `make check`.

## FEAT

### FEAT-3 Workout mode and Home

**Priority:** low, postponed · **Kind:** feature · **Found:** 2026-11-05

**Done.** The workout tables and API ([C2.5.7](../concepts/C2-backend.md#c257-the-workouts-endpoints)), workout mode ([C1.17](../concepts/C1-frontend.md#c117-workout-mode)) and Home ([C1.18](../concepts/C1-frontend.md#c118-home)); finished workouts are already queued on the phone and retried when the app opens and when the network returns, and preferences changed offline wait beside them ([C1.13.4](../concepts/C1-frontend.md#c1134-preferences-on-the-account)); the service worker opens the app with no network, and the query cache kept in IndexedDB for a week opens the screens already seen, and Start works from the active plan, its last sets and its photos read ahead; `SyncIndicator` shows what waits and what the server refused ([C1.21](../concepts/C1-frontend.md#c121-opening-with-no-network)).

**What is missing**, of working offline ([D2.7](../design/D2-decisions.md#d27-offline-and-sync)):
- **The other changes made offline** (plans, exercises), counted by `SyncIndicator` ([D1.6](../design/D1-ui.md#d16-states-and-edge-cases)) with the workouts and the preferences.
- **Sending with the app closed.** The queue of workouts, in `localStorage` ([C1.17.5](../concepts/C1-frontend.md#c1175-the-queue-of-workouts-to-send)), goes when the app opens. Sent by the service worker instead (Background Sync), a workout would leave with the app closed.
- **A notification when a rest ends** with the app in the background.

**Postponed on 2026-11-27**, the last two, for what they cost against what they give:
- **Background Sync exists in Chrome and Edge only:** Safari, every iPhone, and Firefox have none, so there nothing would change. It needs a hand-written service worker (`injectManifest` in place of Workbox's `generateSW`), and the service worker cannot read the `XSRF-TOKEN` cookie Laravel asks for, but through the Cookie Store API, Chromium's too. The smaller way, Workbox's `BackgroundSyncPlugin` on `PUT /api/sessions/…`, replays a failed request from the worker, Chromium only, and a replay after the CSRF token changed is refused (419), leaving it to the app's queue anyway.
- **IndexedDB is not needed yet:** a queued workout is a few tens of kilobytes, and `localStorage` holds hundreds; moving would make every read of the queue asynchronous, indicator and banner included.
- **The notification:** a timer in a page in the background is throttled, and the scheduled local notifications browsers once tried are gone. Reliable, iPhones included, it is a Web Push from the server at the rest's end (VAPID keys, a subscription per device, a scheduled job).

**Recommended.** Take them up when the app has users on Android who lose workouts left in the queue (Background Sync), or when the rest's end is missed in use (the notification); the other changes offline when someone edits plans with no network.

### FEAT-8 Write a plan in a spreadsheet, and import it

**Priority:** low · **Kind:** idea · **Found:** 2026-11-10

**What is missing.** A plan can be imported from a file made by Export ([D3.5.8](../design/D3-data-model.md#d358-the-plan-file)), JSON, complete but not meant to be written by hand ([D2.9](../design/D2-decisions.md#d29-plan-files)). Writing a long plan from paper might be quicker in a spreadsheet than in the editor: a row per exercise, columns for day, exercise, sets, reps, weight, rest, notes.

**Options.**
- A) A downloadable Excel template and its import: `.xlsx` read on the server (a PHP library such as PhpSpreadsheet) or in the browser (SheetJS); exercises matched by name, as the JSON import does by its third rule, and the unknown ones listed for the user to pick or create.
- B) The same with CSV only: no library, but Excel opens and saves CSV with the computer's separator (`;` in Italy) and may turn "8-10" into a date.
- C) Nothing: the editor, with the picker's search and Create «…», is quick enough.

**Recommended.** Defer until there is a real need (a long plan to transcribe from paper); then A, with an Excel template, the format users are most likely to have.

### FEAT-11 Videos of an exercise

**Priority:** low, phase 2 · **Kind:** feature · **Found:** 2026-11-12

**What is missing.** The videos of [D2.5](../design/D2-decisions.md#d25-photos-and-videos) and [D1.4.5](../design/D1-ui.md#d145-exercise-editor): up to 2 per exercise, 30 s and 100 MB each, converted by a queued job with ffmpeg (already in the Docker image) to 720p H.264 without audio, with a poster image, the original deleted; "Processing…" until the job ends; on the exercise's page, muted and looping, full screen on a tap. Photos are done; D1.8 puts video upload in phase 2.

**Options.**
- A) The same shape as the photos: `POST /api/exercises/{id}/videos`, a job of our own that runs ffmpeg (medialibrary's conversions make images, not videos), a `processing` state in the JSON, the panel's field for public exercises.
- B) Only the YouTube link, which already exists ([D1.4.5](../design/D1-ui.md#d145-exercise-editor)).

**Recommended.** A in phase 2; B until then.

## FE

### FE-7 Each logging type's rules are written in several places

**Priority:** medium · **Kind:** refactoring, correctness · **Found:** 2026-12-16

**What is missing.** Which fields each logging type needs or allows is encoded four times: `canComplete()` and `doneSets()` in `workout-session.ts`, `rules()` in `history/workout-edit.ts`, `fieldsFor()` in `workout/set-fields.ts`. "Counted in reps" (`weight_reps` or `reps`) is re-derived in nine places, "a timed set" (`time`, or a set for time) in five, while `canBeForTime()` already exists in `plan-draft.ts`. They all have to agree with the server's `SaveSessionRequest` ([BE-14](#be-14-logging-types-and-record-kinds-as-loose-strings)): the day one of them does not, a set is accepted in one screen and refused in another.

**Where.** `components/workout/` (`workout-session.ts`, `set-fields.ts`, `SetRow.tsx`, `live-records.ts`), `components/history/` (`workout-edit.ts`, `compare.ts`), `components/progress/exercise-progress.ts`, `components/plans/` (`plan-draft.ts`, `editor/EditorSet.tsx`).

**Recommended.** One module of rules beside the `LoggingType` type: `fieldRules(loggingType, forTime)` returning the required and optional fields, `countsReps()`, `isTimed()`, `canBeForTime()`; every place above reads them. Done when no file compares a logging type with a literal but that module, and `make check` passes with the tests unchanged.

### FE-8 Shared helpers live in the plans folder, and set rules are repeated

**Priority:** medium · **Kind:** refactoring, structure · **Found:** 2026-12-16

**What is missing.** Workout mode, history and progress import ids, units and number parsing from `plans/plan-draft.ts` (`newId`, `parseDecimal`, `parseWhole`, `toKilograms`) and formatting from `plans/plan-format.ts` (`weightIn`, `durationText`, `formatDistance`, `formatSeconds`), which imports `workout/clock` in turn: plans and workout import each other. Around sets: Epley's formula is written four times (`compare.ts`, `live-records.ts`, `exercise-progress.ts`, `record-text.ts`), the warm-up filter four, the 0.001 tolerance and "the last time of the same kind" twice each, "Warm-up / Set N" four times, the fallback of `setNumbers()` three; four set-value types are nearly the same.

**Recommended.** `lib/id.ts`, `lib/units.ts` (kg and lb, decimal and whole parsing), the formatters in `lib/format.ts`; a `set-rules.ts` for Epley, working sets, the tolerance and the last time, and `setNumbers()` with a `setLabel()`. `plan-draft.ts` keeps only the draft. Done when no folder imports another area's module for a generic helper, C1's folder tree says where they live, and `make check` passes.

### FE-9 The account's defaults are scattered, the signed-in user typed as maybe missing

**Priority:** medium · **Kind:** refactoring · **Found:** 2026-12-16

**What is missing.** `FALLBACK_REST_SECONDS = 90` is defined in `PlanEditor.tsx` and `useStartWorkout.ts`, which `PlanDetailPage` and `WorkoutScreen` import from a hook's file; `user?.default_rest_seconds ?? FALLBACK_REST_SECONDS` appears five times. The countdown, the weight step, the alarm's sound, tone and volume and the unit keep their own fallbacks in `workout-session.ts`, `stepper.ts`, `alarm.ts`, `WorkoutPreferences.tsx`, `api/auth.ts`. Behind `RequireAuth` the user always exists, yet `ProfilePage`, `WorkoutPreferences`, `HistoryEditPage` and `PlanEditorPage` guard against its absence.

**Recommended.** `ACCOUNT_DEFAULTS` in `api/auth.ts` and a `useSignedInUser(): User` that fills a field missing from an older cached user with its default; the screens read from it. Done when each default is written once.

### FE-10 The api modules follow different patterns

**Priority:** low · **Kind:** refactoring, consistency · **Found:** 2026-12-16

**What is missing.**
- `exerciseKeys.detail` is `[…, language, id]`, plans' and sessions' `[…, id, language]`; hence the predicate at `exercises.ts` that removes an exercise's details, and the keys written as literals in `plans.ts` and `sessions.ts` (`forgetWorkout`).
- Plans have `refreshPlans()`, sessions `refreshWorkouts()`, exercises the same `onSuccess` line seven times.
- `muscles.ts` and `equipment.ts` are clones using `request<{data}>` where the rest use `requestData`.
- A date range's query string is built three ways (`progress.ts` twice by hand, `spanQuery` in `sessions.ts`); a page's `meta` is typed three times.
- `HomeData.recent_sessions` is typed as `WorkoutSession`, so `HomePage` rebuilds each entry as a `CalendarSession`.

**Recommended.** One key order (`[…, id, language]`) with a `detailOf(id)` prefix in each factory, a `refreshExercises()`, a `Paginated<T>` and a `spanParams()` in `http.ts`, the right type for Home's sessions. Done when no query key is written by hand outside its factory.

### FE-11 One per-user store in localStorage, written twice

**Priority:** low · **Kind:** refactoring, structure · **Found:** 2026-12-16

**What is missing.** The queue of workouts to send (`components/workout/session-storage.ts`) and the preferences waiting (`lib/pending-preferences.ts`) read, write, subscribe to the `storage` event and cache their snapshot with nearly the same code; `draft-storage.ts` repeats the same try/catch a third time, and four modules keep a listener `Set` of their own. `lib/pending-sessions.ts` and `lib/useSyncState.ts` import the queue from `components/workout/`. The online state's subscription is copied in `useSyncState.ts`, `useServerWatch.ts` and `usePrepareWorkouts.ts`.

**Recommended.** `lib/owned-storage.ts` (`readOwned`, `writeOwned`, `createOwnedStore`) and a `useOnline()`; the workouts' queue moved to `lib/` beside the preferences. The storage keys stay as they are, or what phones keep is lost. Done when the two queues share the store and `lib/` imports nothing from `components/`.

### FE-12 Dead code, and C1 behind the code

**Priority:** low · **Kind:** clean-up, docs · **Found:** 2026-12-16

**What is missing.**
- Never imported: `components/ui/card.tsx`, `components/ui/separator.tsx`; `EmptyState`'s `comingSoon`, never passed, with `ComingSoon.tsx` and `common.comingSoon`; `ExerciseBlock`'s `upcomingId`, always `null`.
- i18n keys that look unused in the four languages: `app.name`, `app.tagline`, `pages.home.title`, `pages.home.description`, `home.start`, `home.trained`, `workout.start` (checked again before deleting: some keys are built from parts).
- Exported, used only in their own file: `fetchMuscles`, `fetchEquipment`, `fetchExercisePage`, `exerciseListQuery`, `EXERCISES_PER_PAGE`, `fetchSession`, `fetchPlan` (whose comment says Home uses it), `healthKeys`, `muscleKeys`, `equipmentKeys`, `newSet`, `normalizeSupersets`, `formatSetTarget`, `MERGE_ROUNDS_FROM`, `FIELD_STEPS`, `weightText`.
- C1: `week-summary.ts` is now `period-summary.ts` (C1.2, C1.4); the folder tree misses `api/progress.ts` and some of `lib/`; C1.2 calls `lib/` framework-free, and nine of its files import `@/api`; C1.6 says only the preferences patch the cache by hand, and history's edit does too; Plans is said to use `ComingSoon`; C1.19.5 says history's edit draws sets with `SetHeader`/`SetRow`, and it copies their classes instead.

**Recommended.** One branch: delete, un-export, correct C1 (history's edit sharing `SetRow`'s column classes, or C1 saying it does not). Done when `make check` passes and C1 names only files that exist.

### FE-13 Workout mode's screen, the editor's props, summary and history

**Priority:** low · **Kind:** refactoring · **Found:** 2026-12-16

**What is missing.**
- `WorkoutScreen.tsx` (441 lines) holds the reducer's wiring, the resume, saving to the phone, the end-of-rest timer and the announcements beside the header, the run's dots and the footer; `screenDone` repeats the reducer's `skipExercise` check. `ExerciseBlock` and `SupersetRounds` build the same four closures for each `SetRow`.
- The editor passes `dispatch`, `errorOf`, `unit`, `showRpe`, `defaultRestSeconds` and `language` down four levels (PlanEditor → EditorDays → EditorDay → EditorItem → EditorSet), with the same JSDoc copied at each.
- Summary and history's detail draw the same stats card; the outcome banners are written three times (Summary, history's detail, Home); `HistoryEditPage` writes `2000` where Summary has `NOTES_MAX`.
- `ExercisesPage` and `ExercisePicker` both debounce the search with their own `SEARCH_DELAY_MS`; seven pages set a search parameter with `replace: true` by hand.

**Options.**
- A) A `useWorkoutSession()` hook, `WorkoutHeader`, `RunDots`, `WorkoutFooter` and a `WorkoutSetRow`; an `EditorContext`; a `WorkoutStats` and an `OutcomeBanner`; `useExerciseSearch()` and `useReplaceSearchParam()`.
- B) Leave them: each is readable, and long is not wrong.

**Recommended.** A piece by piece, when a feature touches that screen anyway; not a branch of its own.

## BE

### BE-14 Logging types and record kinds as loose strings

**Priority:** medium · **Kind:** refactoring, correctness · **Found:** 2026-12-16

**What is missing.** The record kinds (`e1rm`, `most_reps`, `longest`, `fastest`, `heaviest`) are written in `ProgressController::KIND_ORDER`, twice in `FindRecords`' SQL and in `WorkoutSessionController` (`'fastest'`), against the rule of an enum for every closed list ([C2.2](../concepts/C2-backend.md#c22-code-conventions)). The fields each logging type needs are arrays keyed by strings in `SaveSessionRequest`, and "counted in reps" is repeated in `WorkoutSessionController` and in `FindRecords`' SQL. `FindRecords::current()` and `brokenIn()` end with the same `select distinct on`; its static `toArray()` is called four times with an exercise merged by hand.

**Recommended.** A `RecordKind` enum with its order; `requiredFields()`, `optionalFields()` and `countsReps()` on `LoggingType`, the SQL built from them; one private select for the two queries; a `RecordResource`. With [FE-7](#fe-7-each-logging-types-rules-are-written-in-several-places), the frontend's side of the same rules. Done when the kinds and the types appear as literals only in their enums, `ProgressApiTest` and the workouts' tests unchanged.

### BE-15 Progress's queries in the controller

**Priority:** low · **Kind:** refactoring · **Found:** 2026-12-16

**What is missing.** About 150 lines of `ProgressController` build queries (sets per muscle, the exercises and their recent workouts, an exercise's sets, the records' grouping), where controllers stay thin ([C2.2](../concepts/C2-backend.md#c22-code-conventions)). An exercise's history is read two ways, `SessionExercise::doneBy()` in one and `whereHas` in the other, both for `historyEntry()`; the line loading the sets grouped by exercise is the same in `ProgressController` and `FindLastSets`. `FindLastSets`, an action, returns `LoggedSetResource`s, so `WorkoutSessionController` digs into `->resource` and runs one more query to work out the logging type the SQL already had.

**Recommended.** `Actions/Workouts/ExerciseHistory` (the latest N, or since a date, one path through `doneBy()`), a `MuscleSetCounts`, one loader for the sets; `FindLastSets` selecting the logging type and whether a set is timed, and returning plain data. Done when the controller only validates, calls and returns, `ProgressApiTest` unchanged.

### BE-16 The admin panel allows longer texts than a plan file accepts

**Priority:** medium · **Kind:** bug, not reached yet · **Found:** 2026-12-16

**What is missing.** The API and a plan file's import limit an exercise's name to 100 characters, its description to 2000, its steps to 30 of 1000 each and its aliases to 10 (`StoreExerciseRequest::fieldRules()`, used by `ImportPlanRequest`). The panel's form (`ExerciseForm.php`) allows a name of 255 and sets no limit on the rest. `ExportPlan` writes a public exercise's texts as they are, so a plan using one edited past those limits exports a file its own import refuses (422). The library is within them today: longest name 72, at most 24 steps.

**Recommended.** The limits as constants on `Exercise`, as `YOUTUBE_URL_PATTERN` is, read by the Form Request and the panel's fields; a test exporting a plan with an exercise at the limits and importing it back.

### BE-17 Small query helpers and checks written by hand

**Priority:** low · **Kind:** clean-up · **Found:** 2026-12-16

**What is missing.**
- `started_at` between two moments is written three times (`WorkoutSessionController` twice, `ProgressController`); `span()` is the same in `ListSessionsRequest` and `SessionCalendarRequest`.
- A public exercise is `whereNull('owner_id')` four times outside the model (Filament's `ExerciseResource`, `ImportPlan`); `PlanController` writes `whereNotNull('finished_at')` beside the `finished()` scope.
- `/api/home` runs two queries twice: `Plan::suggestedDay()` reads the days again and calls `lastDoneDayId()`, which `HomeSummary` has just done; a workout's page reads its exercises' ids again in `FindRecords::brokenIn()`.
- `SaveWorkoutSession` checks the owner by hand and throws `AuthorizationException`, beside `WorkoutSessionPolicy`.
- `WorkoutSession::isOpen()` is used nowhere.

**Recommended.** `startedBetween()` and `public()` scopes, `span()` in `ReadsMoments`, `suggestedDay()` taking what Home has loaded, an `update` rule in the policy, `isOpen()` deleted; one branch, the tests unchanged.
