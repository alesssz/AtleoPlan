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
  - [OPS-11 Backend tests in parallel](#ops-11-backend-tests-in-parallel)
- [UI](#ui)
  - [UI-2 Plan editor on a wide screen: the library beside the plan](#ui-2-plan-editor-on-a-wide-screen-the-library-beside-the-plan)
  - [UI-11 The sidebar with labels leaves a tablet in landscape too little room](#ui-11-the-sidebar-with-labels-leaves-a-tablet-in-landscape-too-little-room)
- [FEAT](#feat)
  - [FEAT-3 Workout mode and Home](#feat-3-workout-mode-and-home)
  - [FEAT-8 Write a plan in a spreadsheet, and import it](#feat-8-write-a-plan-in-a-spreadsheet-and-import-it)
  - [FEAT-11 Videos of an exercise](#feat-11-videos-of-an-exercise)
  - [FEAT-22 The active plan's days on Progress](#feat-22-the-active-plans-days-on-progress)
- [FE](#fe)
  - [FE-1 One block for a screen that could not load](#fe-1-one-block-for-a-screen-that-could-not-load)
  - [FE-2 Shared pieces of the screens](#fe-2-shared-pieces-of-the-screens)
  - [FE-3 One dialog to delete and leave](#fe-3-one-dialog-to-delete-and-leave)
  - [FE-4 What a changed workout refreshes](#fe-4-what-a-changed-workout-refreshes)
  - [FE-5 Small helpers of the frontend](#fe-5-small-helpers-of-the-frontend)
  - [FE-6 Helpers of the frontend's tests](#fe-6-helpers-of-the-frontends-tests)
- [BE](#be)
  - [BE-7 Sign-up says that an address is taken](#be-7-sign-up-says-that-an-address-is-taken)
  - [BE-9 One base query for the workout history](#be-9-one-base-query-for-the-workout-history)
  - [BE-10 Validation rules written once](#be-10-validation-rules-written-once)
  - [BE-11 Exercise relations, plan changes and shapes written once](#be-11-exercise-relations-plan-changes-and-shapes-written-once)
  - [BE-12 Small helpers of the backend](#be-12-small-helpers-of-the-backend)
  - [BE-13 Builders and factory states for the tests](#be-13-builders-and-factory-states-for-the-tests)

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

Refinements of what exists, not blocking the MVP: [UI-2](#ui-2-plan-editor-on-a-wide-screen-the-library-beside-the-plan), [UI-11](#ui-11-the-sidebar-with-labels-leaves-a-tablet-in-landscape-too-little-room). Phase 2: the last of **Progress**, [FEAT-22](#feat-22-the-active-plans-days-on-progress); then [FEAT-11](#feat-11-videos-of-an-exercise), [BE-7](#be-7-sign-up-says-that-an-address-is-taken).

Before deploying: the security settings among [OPS-3](#ops-3-deploy-to-the-free-server)'s steps.

Code clean-up, a branch at a time between features, in this order: [FE-1](#fe-1-one-block-for-a-screen-that-could-not-load) and [FE-2](#fe-2-shared-pieces-of-the-screens) with [FE-3](#fe-3-one-dialog-to-delete-and-leave); [BE-9](#be-9-one-base-query-for-the-workout-history); [BE-10](#be-10-validation-rules-written-once); [FE-4](#fe-4-what-a-changed-workout-refreshes) with [FE-5](#fe-5-small-helpers-of-the-frontend); [BE-13](#be-13-builders-and-factory-states-for-the-tests) with [FE-6](#fe-6-helpers-of-the-frontends-tests); then [BE-11](#be-11-exercise-relations-plan-changes-and-shapes-written-once), [BE-12](#be-12-small-helpers-of-the-backend) and [OPS-11](#ops-11-backend-tests-in-parallel).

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

**What is missing.** `frontend/package.json` forces `workbox-build`'s `glob` to 14 ([H3.7.1](../how-to/H3-frontend.md#h371-a-vulnerable-package-deep-in-the-tree-overrides)): its own range, `^11.0.1`, has an advisory (GHSA-3g3m-2fjr-6pw4) and brings `minimatch` 10, which has another (GHSA-g3hv-75wg-m249); 14 fixes both. Build time only, but a version `workbox-build` was not tested with. Checked on 2026-11-27: `workbox-build` 7.4.1, the latest, still asks for `^11.0.1`.

**Recommended.** When `workbox-build` (through `vite-plugin-pwa`) accepts `glob` 14, remove the override and the `"//"` note, `npm install`, `npm ls glob minimatch`, then `make fe-build` must still list the precached files; in a `chore/…` branch with `make check`.

### OPS-11 Backend tests in parallel

**Priority:** low · **Kind:** CI, speed · **Found:** 2026-12-04

**What is missing.** The Pest tests take 35–40 s in CI and more on a busy computer, one process at a time.

**Where.** `backend/composer.json` (`brianium/paratest`), `make test`, `.github/workflows/ci.yml`, `tests/Feature/TestDatabaseTest.php`, `backend/phpunit.xml`.

**Options.**
- A) `php artisan test --parallel`: Laravel makes a database per process (`atleoplan_test_test_1`, `_2`…). The guard that the tests run on `atleoplan_test` must accept those names, and only those, without weakening `phpunit.xml`'s overrides.
- B) Leave it: 40 s, and CI's longest wait was the image (now cached).

**Recommended.** A only if the backend's job is again the slow one; the guard is the delicate part, checked by pointing a test run at `atleoplan` and seeing it refused.

## UI

### UI-2 Plan editor on a wide screen: the library beside the plan

**Priority:** low · **Kind:** desktop layout · **Found:** 2026-11-07

**What is missing.** [D1.4.8](../design/D1-ui.md#d148-plan-editor) asks, on desktop, for two columns: the library on the left, the plan on the right, exercises dragged from the library into a day. The editor ([C1.16](../concepts/C1-frontend.md#c116-the-plan-editor)) adds exercises from a picker window on every width, which works but leaves a wide screen half empty. Since the editor has two steps ([C1.16.7](../concepts/C1-frontend.md#c1167-two-steps-one-draft)), the columns belong in the second: the library on the left, the open tab's exercises on the right.

**Options.**
- A) From 1024 px, the picker's list as a left column, and dnd-kit dragging from it into the open day: a second kind of draggable, and each day a droppable.
- B) The same two columns, adding with a "+" on each library row, without dragging across.

**Recommended.** B first: it gives the layout for a fraction of the work, reusing `ExercisePicker`'s list; dragging across can follow if it is missed.

### UI-11 The sidebar with labels leaves a tablet in landscape too little room

**Priority:** low · **Kind:** tablets · **Found:** 2026-11-30

**What is missing.** The sidebar gets its labels, and grows from 72 to 240 px, at 1024 px ([D1.5 "Breakpoints"](../design/D1-ui.md#d15-design-system)). Between 1024 and 1280 px are mostly tablets held sideways (an iPad about 1080, an iPad Air 1180) and narrow windows: they count as desktops and lose 240 px to labels, so a page in two columns does not fit. Home already goes by its own width and stays in one column there ([C1.18.1](../concepts/C1-frontend.md#c1181-the-pieces)); the plan editor's two columns ([UI-2](#ui-2-plan-editor-on-a-wide-screen-the-library-beside-the-plan)) and Progress's grid would meet the same limit.

**Options.**
- A) Labels from 1280 px: icons from 640 to 1280, so a tablet sideways keeps about 930 px and two columns fit. Every page changes in that band, and the breakpoints' table with it.
- B) Keep 1024 px, and let each page in columns go by its own width with a container query, as Home does.

**Recommended.** Decide with UI-2, which is the next page in two columns: A if tablets sideways should get the columns, B otherwise.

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

### FEAT-22 The active plan's days on Progress

**Priority:** low · **Kind:** feature, phase 2 · **Found:** 2026-11-30

**What is missing.** At the bottom of Progress's Overview ([D1.4.12](../design/D1-ui.md#d1412-progress)), the active plan's days, one row each: how many times it was done, when last, its real duration on average against its estimate. Comparing the days is the point: which is skipped, which runs long. Durations rather than volumes, which add up unlike exercises ([D2.8](../design/D2-decisions.md#d28-workout-rules)).

**Where.** `plan_day_id` added to `GET /api/sessions/calendar`'s rows; the estimates are `GET /api/home`'s days. The rows in the browser, as the Overview's weeks ([C1.22](../concepts/C1-frontend.md#c122-progress)).

**Recommended.** At the bottom of the Overview, after the records. Done when each day of the active plan shows its count, last time and durations, a day never done says so, and no active plan shows nothing.

## FE

### FE-1 One block for a screen that could not load

**Priority:** medium · **Kind:** refactoring, consistency · **Found:** 2026-12-04

**What is missing.** "Could not load, Retry" is written by hand on ten screens, and "Not found, Back" on five; the copies have drifted (the large button missing on five, the spinner while retrying on two, two gaps). The exercise editor with no network says "Exercise not found" and offers no Retry.

**Where.** `HistoryPage`, `ExercisesPage`, `ProgressRecordsPage`, `ProgressExercisesPage`, `ProgressPage`, `PlansPage`, `ExerciseProgressPage`, `HomePage`, `AddToPlanButton` (two); `HistoryDetailPage`, `HistoryEditPage`, `ExerciseDetailPage`, `PlanDetailPage`, `PlanEditorPage`, `ExerciseEditorPage`.

**Recommended.** `components/LoadError.tsx` (`message`, `onRetry`, `retrying`, `notFound: { message, to, label }`) and `isNotHere(error)` in `lib/http.ts` for 403 and 404; the editor tells a missing exercise from a failed request.

### FE-2 Shared pieces of the screens

**Priority:** low · **Kind:** refactoring · **Found:** 2026-12-04

**What is missing.** Pieces written by hand many times:
- the exercise's photo or a dumbbell, 11 times, `loading="lazy"` on some only;
- the loading skeleton with its hidden label, 17 times;
- a card section with its heading and a fixed id, 5 times;
- the back link with its arrow, 5 times.

**Where.** `PlanItemRow`, `ExerciseListItem`, `EditorItem`, `ExercisePicker`, `SessionExercises`, `ExerciseBlock`, `UpNextCard`, `SupersetRounds`, `HistoryEditPage`; every page with a skeleton; `WeeksSection`, `MuscleSetsCard`, `RecentRecords`, `ExerciseProgressView`; the detail pages.

**Recommended.** `ExerciseThumb` (`photo`, `size`, `lazy`), `Loading` and `SkeletonRows`, `CardSection` (with `useId`), `BackLink`.

### FE-3 One dialog to delete and leave

**Priority:** low · **Kind:** refactoring · **Found:** 2026-12-04

**What is missing.** Deleting an exercise, a plan and a workout use the same dialog written three times: title, text, the error, Cancel, a red button that waits, then back to the list.

**Where.** `ExerciseDetailPage.tsx` (202–232), `PlanDetailPage.tsx` (315–338), `HistoryDetailPage.tsx` (163–185).

**Recommended.** `components/ConfirmDeleteDialog.tsx`; the summary's and the editor's dialogs, which behave differently, stay theirs.

### FE-4 What a changed workout refreshes

**Priority:** medium · **Kind:** refactoring, consistency · **Found:** 2026-12-04

**What is missing.** After a workout is saved, edited or deleted, history and Home are refreshed by the same two lines in five places, and "saved, refused or waiting" is worked out in three: a new place that forgets Home would show it stale.

**Where.** `api/sessions.ts` (261–263), `finish-workout.ts` (26–30), `usePendingSessions.ts` (27), `HistoryEditPage.tsx` (107–110), `SummaryPage.tsx` (125–170).

**Recommended.** `refreshWorkouts(queryClient)` and `forgetWorkout(queryClient, id)` in `api/sessions.ts`, as `refreshPlans` in `api/plans.ts`; `outcomeOf(report, id)` in `lib/pending-sessions.ts`.

### FE-5 Small helpers of the frontend

**Priority:** low · **Kind:** refactoring · **Found:** 2026-12-04

**What is missing.**
- Short dates built by hand in seven places;
- the name and alias search twice;
- "15 more" twice;
- `request(…).then(answer => answer.data)` 20 times, and the next page of a list twice;
- `weight_unit ?? 'kg'` 12 times;
- a day's default name three times;
- the two segmented button groups.

Two functions named `durationText`, one for seconds and one for weeks, invite the wrong import.

**Where.** `lib/format.ts`, `lib/folded.ts`, `lib/http.ts`, `api/*.ts`, `lib/plan-schedule.ts`, `components/plans/plan-format.ts`, and the pages that use them.

**Recommended.** `formatShortDate`, `matchesSearch`, `useShownCount`, `requestData` and `nextPageOf`, `useWeightUnit`, `dayName`; the weeks' `durationText` renamed. When touching those files, not as one big branch.

### FE-6 Helpers of the frontend's tests

**Priority:** low · **Kind:** tests · **Found:** 2026-12-04

**What is missing.** `refresh()` copied in three test files; a whole logged set written out about 14 times, and an exercise's workouts built twice; the routes shaped like the app's in two files; `{ status: 200, body: { data } }` 79 times.

**Where.** `ExercisesPage.test.tsx`, `PlanDetailPage.test.tsx`, `HomePage.test.tsx`; `workout-session.test.ts`, `WorkoutPage.test.tsx`, `exercise-progress.test.ts`, `ExerciseProgressPage.test.tsx`; `VerifyEmailPage.test.tsx`, `guards.test.tsx`; `src/test/`.

**Recommended.** `refresh`, `testLoggedSet`, `testExerciseWorkout`, `appShapeRoutes` and `ok(data)` in `src/test/`.

## BE

### BE-7 Sign-up says that an address is taken

**Priority:** low until the app is public · **Kind:** security · **Found:** 2026-11-26

**What is missing.** Signing up with an address that has an account answers 422 "The email has already been taken", so anyone can learn who uses the app, one address at a time (30 a minute per address, [C2.7.4](../concepts/C2-backend.md#c274-slowing-down-password-guessing)). Asking for a reset no longer tells ([C2.7.5](../concepts/C2-backend.md#c275-forgot-password)).

**Options.**
- A) Sign-up answers an address already taken as a new one: the same 201 and "Confirm your email" screen, with no account made and nobody signed in; the address's owner gets an email instead, "Someone tried to sign up with your address: if it was you, sign in, or reset your password". Possible now that a new account must confirm its address ([C2.7.10](../concepts/C2-backend.md#c2710-confirming-the-address)). The screen must then work without a session, and someone who mistyped their own address waits for an email that goes to its owner.
- B) Leave it: the limit per address slows a list down, and many apps answer the same way.

**Recommended.** A before opening the app to other users (phase 2); until then it is not deployed, so nothing is exposed. Done when signing up with a known address and with a new one give the same answer, the owner gets the email, and no session or account is made for the known one.

### BE-9 One base query for the workout history

**Priority:** medium · **Kind:** refactoring, safety · **Found:** 2026-12-04

**What is missing.** "The user's, finished, not deleted, with a set" is written by hand four times with `DB::table`, where `SoftDeletes` does not apply: one filter forgotten in a new query would show deleted workouts. Warm-ups are left out three ways. Dates read from the database are turned to JSON five times, twice without saying they are UTC (right only because the app runs in UTC).

**Where.** `ProgressController.php` (64–71, 101–106, 139–145), `FindLastSets.php` (55–66), `WorkoutSession.php` (123, 130–131), `FindRecords.php` (59, 173), `PlanResource.php` (66).

**Recommended.** `SessionExercise::doneBy(int $userId, bool $withSets = true)` returning the base query; `FindRecords::SCORED` fills `SetType::WarmUp->value` as it fills `{exercises}`; `App\Support\DbMoment::toJson(?string)`, always UTC. Done when no query repeats the filters and the tests pass unchanged.

### BE-10 Validation rules written once

**Priority:** medium · **Kind:** refactoring, consistency · **Found:** 2026-12-04

**What is missing.** The limits of a plan (name, goal, notes, 14 days, 30 items, supersets) are written in the editor's request and again in the file import's; an exercise's (name, description, steps, muscles, YouTube link) in its request and the import's; "public or the user's own exercise" twice. One changed alone lets the editor and the import disagree. The admin panel's YouTube field accepts any address, where the app accepts YouTube's only.

**Where.** `PlanRequest.php` (86–109), `ImportPlanRequest.php` (43–67), `StoreExerciseRequest.php` (38–52), `SaveSessionRequest.php` (126–129), `ExerciseForm.php` (70–73).

**Recommended.** `PlanRequest::planRules(string $prefix = '')`, `StoreExerciseRequest::textRules(string $prefix)`, `Exercise::YOUTUBE_URL_PATTERN`, `Exercise::existsRuleFor(User)`; the panel's field gets the pattern too.

### BE-11 Exercise relations, plan changes and shapes written once

**Priority:** low · **Kind:** refactoring · **Found:** 2026-12-04

**What is missing.**
- The relations loaded with an exercise (`equipment`, `muscles`, `media`) are listed in four places: one forgotten brings back a query per exercise.
- "Change the schedule, clear the duration notice, raise the version" is written in two actions and two controller methods.
- `new PlanResource($plan->loadCount('days'))` five times; the `{session, sets}` entry of an exercise's history twice.

**Where.** `ExerciseController.php` (27), `ExercisesTable.php` (34), `PlanController.php` (35–37, 129–153, 136–203), `WorkoutSessionController.php` (38–40), `SaveWorkoutSession.php` (103–105), `SavePlan.php` (91–93), `ProgressController.php` (155–162, 199–207).

**Recommended.** `Exercise::CARD_RELATIONS` (the export keeps leaving `media` out), `Plan::reschedule(array $attributes)`, a private `summary()` in `PlanController`, one builder of the history entry.

### BE-12 Small helpers of the backend

**Priority:** low · **Kind:** refactoring · **Found:** 2026-12-04

**What is missing.** Small things written twice or three times: the photos' order and count checks and their type and size limits; a date read as UTC from a request, and paging; the muscles' roles turned into pivot rows; names sorted by the language's rules; a Filament action's name.

**Where.** `ExercisePhotos.php`, `StoreExercisePhotoRequest.php`, `ReorderExercisePhotosRequest.php`, `ExerciseForm.php`, `Exercise.php` (286); `ExerciseSetsRequest.php`, `ListSessionsRequest.php`, `SessionCalendarRequest.php`, `ListExercisesRequest.php`; `ImportFreeExercise.php`, `SavePublicExercise.php`; `MuscleController.php`, `EquipmentController.php`, `ExercisesTable.php`; `ExerciseResource.php`, `UserResource.php`.

**Recommended.** One at a time, when touching those files: constants and methods on `ExercisePhotos`, request traits (`ReadsMoments`, `Paginates`), `MuscleRole::pivotRows()`, `LocalSort::byName()`.

### BE-13 Builders and factory states for the tests

**Priority:** low · **Kind:** tests · **Found:** 2026-12-04

**What is missing.** "A finished workout with these sets" is built by three near-identical helpers (and inline in several tests); Pest helpers are global functions, so two of the same name would clash. A primary muscle is attached the long way 13 times, a plan with days and items about 10, a plan made active 10. Two identical uuid helpers; a plan's body typed five times.

**Where.** `SessionReadApiTest.php` (28–37), `ProgressApiTest.php` (48–57), `RecordsTest.php` (28–37), `WorkoutTablesTest.php` (31–40); the factories; `tests/Pest.php`.

**Recommended.** `WorkoutSessionFactory::withSets(Exercise, array $sets)`; `ExerciseFactory::withMuscle()`, `PlanFactory::withDays()` and `active()`; `uuid()` and `planBody()` in `tests/Pest.php`. C2.11 and H2 updated with them.
