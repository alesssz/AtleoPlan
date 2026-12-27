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
  - [OPS-12 A reset for production](#ops-12-a-reset-for-production)
- [FEAT](#feat)
  - [FEAT-3 Workout mode and Home](#feat-3-workout-mode-and-home)
  - [FEAT-8 Write a plan in a spreadsheet, and import it](#feat-8-write-a-plan-in-a-spreadsheet-and-import-it)
  - [FEAT-25 Google-only sign-in in production](#feat-25-google-only-sign-in-in-production)
- [FE](#fe)
  - [FE-13 Workout mode's screen, the editor's props, summary and history](#fe-13-workout-modes-screen-the-editors-props-summary-and-history)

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

Before deploying: Google-only sign-in, [FEAT-25](#feat-25-google-only-sign-in-in-production); then [OPS-3](#ops-3-deploy-to-the-free-server).

Code clean-up: [FE-13](#fe-13-workout-modes-screen-the-editors-props-summary-and-history), when a feature touches those screens.

## OPS

### OPS-2 Check that the AtleoPlan name is free

**Priority:** medium · **Kind:** naming · **Found:** 2026-11-05

**What is missing.** The name ([D2.1](../design/D2-decisions.md#d21-name)) has not been checked against domains (`.app`, `.com`), App Store, Play Store and EU trademarks (EUIPO).

**Recommended.** Check before buying a domain or opening store accounts; DuckDNS needs no check.

### OPS-3 Deploy to the free server

**Priority:** low · **Kind:** deployment, postponed · **Found:** 2026-11-05

**What is missing.** The production stack is ready and tried locally ([H6](../how-to/H6-deployment.md)), but the app runs only on the computer. Putting it online waits until the app is worth it, and after [FEAT-25](#feat-25-google-only-sign-in-in-production).

**Steps.**
- Check the free tiers again (Oracle, DuckDNS): they change often.
- The first deploy, [H6.3](../how-to/H6-deployment.md#h63-the-first-deploy): the Oracle account and VM, the DuckDNS name, the server's `.env`, Google's client with the production return address and the app published ([S1.11.6](../start/S1-setup.md#s1116-later-when-deploying)), then `make prod-deploy`, `make prod-library`, `make prod-admin`.
- The copy of the backups on Google Drive, and one restore tried ([H6.5](../how-to/H6-deployment.md#h65-backups)).
- On an iPhone, which installs only from HTTPS: the Share menu's steps from Home's banner and Profile, the icon on the home screen, the black status bar ([H3.8.5](../how-to/H3-frontend.md#h385-installing-the-app)).
- Then [D2.6](../design/D2-decisions.md#d26-hosting), [S1](../start/S1-setup.md) and the README say it is online.

**Recommended.** Deploy from `main` only, after `make check`; the steps in H6 in order.

### OPS-6 Drop the glob override

**Priority:** low · **Kind:** dependencies · **Found:** 2026-11-17

**What is missing.** `frontend/package.json` forces `workbox-build`'s `glob` to 14 ([H3.7.1](../how-to/H3-frontend.md#h371-a-vulnerable-package-deep-in-the-tree-overrides)): its own range, `^11.0.1`, has two advisories (GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g) and brings `minimatch` 10, which has two more (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4); 14 fixes all four. Build time only, but a version `workbox-build` was not tested with.

**Checked on 2026-12-15.** `workbox-build` 7.4.1, the latest, still asks for `^11.0.1`, and `vite-plugin-pwa` 2.0.0 for `workbox-build` `^7.4.1`; `glob` 11.1.0, the last 11, is not fixed. Without the override `npm audit` finds the four, and its only fix (`--force`) takes `vite-plugin-pwa` back to 1.1.0.

**Recommended.** When `workbox-build` (through `vite-plugin-pwa`) accepts `glob` 14, remove the override and the `"//"` note, `npm install`, `npm ls glob minimatch`, then `make fe-build` must still list the precached files; in a `chore/…` branch with `make check`.

### OPS-12 A reset for production

**Priority:** low · **Kind:** deployment · **Found:** 2026-12-24

**What is missing.** Nothing empties the production database as `make fresh` does locally. Rarely needed, and dangerous: the database and the photos go together, since one without the other is a broken library.

**Recommended.** A `prod-reset` target behind a stronger guard than `confirm`: the project's name typed, `APP_ENV=production` checked inside the container, `make prod-backup` run first; then `migrate:fresh --force`, the two `media-library:clean` of `make fresh`, and `make prod-library`.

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

### FEAT-25 Google-only sign-in in production

**Priority:** medium · **Kind:** deployment, sign-in · **Found:** 2026-12-24

**What is missing.** Production sends no email ([D2.6](../design/D2-decisions.md#d26-hosting)), but the app still offers signing up with a password: such an account waits for a confirmation email that never comes, and a forgotten password has no reset. Signing in with Google is the only way that works there.

**Where.** The sign-up route (`SignUpController`), Fortify's password reset (`config/fortify.php`), the password change on Profile; `LoginPage`'s form, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, Profile's password section; their tests.

**Options.**
- A) A setting, `AUTH_PASSWORDS=false` in production: the sign-up and reset routes off on the server (so refused even when called directly), and the frontend reading it from an endpoint it already calls, so one image serves both cases.
- B) A build flag for the frontend (`VITE_…`) beside the server's setting: simpler on the frontend, two settings to keep in step.

**Recommended.** A, tested both ways; the accounts with a password keep signing in with it, so a demo account still works locally.

## FE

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
