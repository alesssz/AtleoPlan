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
  - [OPS-8 Vite's proxy hides the browser's host from Laravel](#ops-8-vites-proxy-hides-the-browsers-host-from-laravel)
- [UI](#ui)
  - [UI-2 Plan editor on a wide screen: the library beside the plan](#ui-2-plan-editor-on-a-wide-screen-the-library-beside-the-plan)
  - [UI-11 The sidebar with labels leaves a tablet in landscape too little room](#ui-11-the-sidebar-with-labels-leaves-a-tablet-in-landscape-too-little-room)
  - [UI-12 Two kinds of select, one of them the browser's](#ui-12-two-kinds-of-select-one-of-them-the-browsers)
- [FEAT](#feat)
  - [FEAT-3 Workout mode and Home](#feat-3-workout-mode-and-home)
  - [FEAT-5 New records during a workout](#feat-5-new-records-during-a-workout)
  - [FEAT-6 Edit a past workout](#feat-6-edit-a-past-workout)
  - [FEAT-7 An exercise's own history](#feat-7-an-exercises-own-history)
  - [FEAT-8 Write a plan in a spreadsheet, and import it](#feat-8-write-a-plan-in-a-spreadsheet-and-import-it)
  - [FEAT-10 Google on Profile](#feat-10-google-on-profile)
  - [FEAT-11 Videos of an exercise](#feat-11-videos-of-an-exercise)
  - [FEAT-12 Choose the sound at the end of a rest or a timed set](#feat-12-choose-the-sound-at-the-end-of-a-rest-or-a-timed-set)
  - [FEAT-13 The volume of the sound](#feat-13-the-volume-of-the-sound)
  - [FEAT-22 Progress by day of the plan](#feat-22-progress-by-day-of-the-plan)
- [BE](#be)
  - [BE-7 Sign-up says that an address is taken](#be-7-sign-up-says-that-an-address-is-taken)
- [DATA](#data)
  - [DATA-4 Weighted holds and carries have no fitting logging type](#data-4-weighted-holds-and-carries-have-no-fitting-logging-type)

## How this page works

- **One point, one branch** ([P1.1](P1-conventions.md#p11-git)); several small points may share one.
- **Done means deleted.** The branch that does a point removes its entry in the same commit. What the change did is told by the commit and by the section it touched, not here.
- **IDs are never reused.** Each entry has an area prefix and a number (`UI-5`, `BE-2`), kept for good. Each area counts on its own; the next number is one above the highest ever used in that area (`git log -S "UI-" -- docs/project/backlog.md` finds deleted ones).
- **Areas:** `UI` interface, `FEAT` features, `BE` server, `DATA` database, `OPS` tooling, CI, deployment, `SEC` security, `DOCS` documentation. They appear with their first entry and go when they empty.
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

Refinements of what exists, not blocking the MVP: [UI-2](#ui-2-plan-editor-on-a-wide-screen-the-library-beside-the-plan), [UI-11](#ui-11-the-sidebar-with-labels-leaves-a-tablet-in-landscape-too-little-room), [UI-12](#ui-12-two-kinds-of-select-one-of-them-the-browsers), [FEAT-5](#feat-5-new-records-during-a-workout), [FEAT-6](#feat-6-edit-a-past-workout), [FEAT-7](#feat-7-an-exercises-own-history), [FEAT-10](#feat-10-google-on-profile). Workout mode from use in the gym: [FEAT-12](#feat-12-choose-the-sound-at-the-end-of-a-rest-or-a-timed-set), [FEAT-13](#feat-13-the-volume-of-the-sound). Phase 2: [FEAT-11](#feat-11-videos-of-an-exercise), [FEAT-22](#feat-22-progress-by-day-of-the-plan), [BE-7](#be-7-sign-up-says-that-an-address-is-taken).

Before deploying: the security settings among [OPS-3](#ops-3-deploy-to-the-free-server)'s steps.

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

### OPS-8 Vite's proxy hides the browser's host from Laravel

**Priority:** low · **Kind:** development setup · **Found:** 2026-11-20

**What is missing.** `vite.config.ts` says "No changeOrigin: Laravel must see the browser's host", but a proxy entry given as a plain string gets `changeOrigin: true` from Vite: Laravel sees `localhost:8500` on every request through `/api`, `/sanctum`, `/storage` and `/auth/`, whatever address the browser opened. Signing in is unaffected, since Sanctum recognises the app by `Origin` and `Referer`, but in development the `host` of the Google sign-in log lines ([C2.7.8](../concepts/C2-backend.md#c278-signing-in-with-google)) is always the same and tells nothing, and anything built from the request's host (`url()`, signed links) differs from production, where Caddy passes the browser's host on.

**Where.** `frontend/vite.config.ts`: `server.proxy`, its comment, and `preview`, which reuses it; `trace()` in `GoogleSignInController`.

**Options.**
- A) Each entry as `{ target: backendUrl, changeOrigin: false }`: Laravel sees `localhost:5673` (or `4673` for the preview), as it sees the public host behind Caddy.
- B) Keep `changeOrigin` and add `xfwd: true`, so the proxy sends `X-Forwarded-Host`; Laravel reads it only once the proxy is trusted (`trustProxies`), one more difference from production.
- C) Only correct the comment, and leave `host` out of the log.

**Recommended.** A: development then matches production, and the comment becomes true. Done when the log's `host` shows `localhost:5673`, and signing in with a password and with Google, the photos under `/storage` and a password reset link all work as before, through `make dev` and through the preview.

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

### UI-12 Two kinds of select, one of them the browser's

**Priority:** low · **Kind:** visual consistency · **Found:** 2026-11-30

**What is missing.** The app's menus come in two kinds. Language, theme, the workout preferences and a set's type use Radix's `Select`: a button and a list drawn in the app's style, as the ⋯ menu is. The rest use `NativeSelect`, the browser's own `<select>` with a border: the menu of days (Home's card, a plan's page, the editor), the number of days and "Move to day" in the editor, the library's filters, an exercise's logging type and equipment. Closed they almost match; open they are the system's list, grey and square on desktop, unlike anything else in the app.

**Where.** `components/ui/native-select.tsx` and its uses: `ActivePlanCard.tsx`, `DayTabs.tsx`, `EditorOverview.tsx`, `EditorItem.tsx`, `ExerciseFilters.tsx`, `ExerciseForm.tsx`; `components/ui/select.tsx` for the other kind.

**Options.**
- A) One component, `AppSelect`: Radix's `Select` where there is a mouse, the native one on a touch screen (`pointer: coarse`), where the phone's own picker is the better list and works with `register()` as now.
- B) Radix's `Select` everywhere, phones included: one look, but long lists (17 muscles, 14 days) scroll in a small popover instead of the system's picker.
- C) Keep the native select and restyle only what CSS reaches, the closed field: the open list stays the system's.

**Recommended.** A: the app's look on desktop, where the native list jars, and on phones the picker the filters were designed around ([D1.4.3](../design/D1-ui.md#d143-exercise-library)). Done when no screen opens the browser's list on desktop, and a phone still opens its own picker; the closed field looks the same in both kinds.

## FEAT

### FEAT-3 Workout mode and Home

**Priority:** low, postponed · **Kind:** feature · **Found:** 2026-11-05

**Done.** The workout tables and API ([C2.5.7](../concepts/C2-backend.md#c257-the-workouts-endpoints)), workout mode ([C1.17](../concepts/C1-frontend.md#c117-workout-mode)) and Home ([C1.18](../concepts/C1-frontend.md#c118-home)); finished workouts are already queued on the phone and retried when the app opens and when the network returns, and preferences changed offline wait beside them ([C1.13.4](../concepts/C1-frontend.md#c1134-preferences-on-the-account)); the service worker opens the app with no network, and the query cache kept in IndexedDB for a week opens the screens already seen, and Start works from the active plan, its last sets and its photos read ahead; `SyncIndicator` shows what waits and what the server refused ([C1.21](../concepts/C1-frontend.md#c121-opening-with-no-network)). Live records are tracked in [FEAT-5](#feat-5-new-records-during-a-workout); Home's recent records wait for Progress (phase 2).

**What is missing**, of working offline ([D2.7](../design/D2-decisions.md#d27-offline-and-sync)):
- **The other changes made offline** (plans, exercises), counted by `SyncIndicator` ([D1.6](../design/D1-ui.md#d16-states-and-edge-cases)) with the workouts and the preferences.
- **Sending with the app closed.** The queue of workouts, in `localStorage` ([C1.17.5](../concepts/C1-frontend.md#c1175-the-queue-of-workouts-to-send)), goes when the app opens. Sent by the service worker instead (Background Sync), a workout would leave with the app closed.
- **A notification when a rest ends** with the app in the background.

**Postponed on 2026-11-27**, the last two, for what they cost against what they give:
- **Background Sync exists in Chrome and Edge only:** Safari, every iPhone, and Firefox have none, so there nothing would change. It needs a hand-written service worker (`injectManifest` in place of Workbox's `generateSW`), and the service worker cannot read the `XSRF-TOKEN` cookie Laravel asks for, but through the Cookie Store API, Chromium's too. The smaller way, Workbox's `BackgroundSyncPlugin` on `PUT /api/sessions/…`, replays a failed request from the worker, Chromium only, and a replay after the CSRF token changed is refused (419), leaving it to the app's queue anyway.
- **IndexedDB is not needed yet:** a queued workout is a few tens of kilobytes, and `localStorage` holds hundreds; moving would make every read of the queue asynchronous, indicator and banner included.
- **The notification:** a timer in a page in the background is throttled, and the scheduled local notifications browsers once tried are gone. Reliable, iPhones included, it is a Web Push from the server at the rest's end (VAPID keys, a subscription per device, a scheduled job).

**Recommended.** Take them up when the app has users on Android who lose workouts left in the queue (Background Sync), or when the rest's end is missed in use (the notification); the other changes offline when someone edits plans with no network.

### FEAT-5 New records during a workout

**Priority:** low · **Kind:** feature · **Found:** 2026-11-07

**What is missing.** [D1.4.9](../design/D1-ui.md#d149-workout-mode) asks for a **New record** badge on a set that beats a personal record, as soon as it is ticked, and [D1.4.10](../design/D1-ui.md#d1410-workout-summary) for the records broken, highlighted in the summary ([C1.19](../concepts/C1-frontend.md#c119-the-summary-and-history)). There are no records yet: they come with Progress ([D1.4.12](../design/D1-ui.md#d1412-progress), phase 2).

**Options.**
- A) An endpoint with the user's best per exercise (heaviest weight, best estimated one-rep max, [D2.8](../design/D2-decisions.md#d28-workout-rules)), read at Start with `last-sets`; the comparison in the browser, so it works offline, during the workout and in the summary.
- B) The records only in the summary and history, worked out by the backend (`meta` of `GET /api/sessions/{id}`, beside `meta.last_sets`).

**Recommended.** A, with the records of Progress: the badge mid-workout is the motivating moment, and the comparison is a few lines once the bests are known; the summary then shows the same badges.

**Two kinds of best with a time.** A hold (a dead hang, a plank, logged by time) is better longer. Reps done as fast as possible (a plan item's `for_time`, [C1.17.9](../concepts/C1-frontend.md#c1179-exercises-done-as-fast-as-possible)) are better with the same reps in less time, and the set says so itself: it has both `reps` and `duration_seconds`. The comparison with last time already follows this (`compare.ts`); the records should too, and keep the two kinds apart, as last time does.

### FEAT-6 Edit a past workout

**Priority:** low · **Kind:** feature · **Found:** 2026-11-08

**What is missing.** [D1.4.11](../design/D1-ui.md#d1411-history) asks for a past workout's page to be editable: fix a wrong weight, add a forgotten set, change the feeling or the notes. The page is read-only today ([C1.19](../concepts/C1-frontend.md#c119-the-summary-and-history)); the backend already takes a whole workout again with `PUT /api/sessions/{id}` ([C2.5.7](../concepts/C2-backend.md#c257-the-workouts-endpoints)).

**Options.**
- A) An Edit button opening the workout in a form like workout mode's rows (`SetRow` without ✓ and the timer), turned back into the `PUT` body by a function the reverse of `toSessionInput()`; sent through the queue, so it works offline.
- B) Each value editable in place on the workout's page, one request per change: no such endpoint exists, and a whole-workout `PUT` per field is wasteful.

**Recommended.** A: one body, one request, the rules already tested by the backend.

### FEAT-7 An exercise's own history

**Priority:** low · **Kind:** feature · **Found:** 2026-11-08

**What is missing.** [D1.4.4](../design/D1-ui.md#d144-exercise-details) gives an exercise's page a **My history** tab: the last sessions with that exercise, the best set, the estimated one-rep max. History lists whole workouts only.

**Options.**
- A) `GET /api/exercises/{id}/history`: the user's sets of that exercise, by workout, newest first, paged, with the best set and the estimated one-rep max ([D2.8](../design/D2-decisions.md#d28-workout-rules)) worked out by the database; the tab drawn with `SessionExercises` and `loggedSetText()`, each workout compared with the one before by `compareExercise()`.
- B) Wait for Progress's "by exercise" chart (phase 2), which needs the same data, and build both together.

**Recommended.** B, unless the tab is missed before phase 2: the data, the endpoint and the best-set rules are the same as the chart's.

### FEAT-8 Write a plan in a spreadsheet, and import it

**Priority:** low · **Kind:** idea · **Found:** 2026-11-10

**What is missing.** A plan can be imported from a file made by Export ([D3.5.8](../design/D3-data-model.md#d358-the-plan-file)), JSON, complete but not meant to be written by hand ([D2.9](../design/D2-decisions.md#d29-plan-files)). Writing a long plan from paper might be quicker in a spreadsheet than in the editor: a row per exercise, columns for day, exercise, sets, reps, weight, rest, notes.

**Options.**
- A) A downloadable Excel template and its import: `.xlsx` read on the server (a PHP library such as PhpSpreadsheet) or in the browser (SheetJS); exercises matched by name, as the JSON import does by its third rule, and the unknown ones listed for the user to pick or create.
- B) The same with CSV only: no library, but Excel opens and saves CSV with the computer's separator (`;` in Italy) and may turn "8-10" into a date.
- C) Nothing: the editor, with the picker's search and Create «…», is quick enough.

**Recommended.** Defer until there is a real need (a long plan to transcribe from paper); then A, with an Excel template, the format users are most likely to have.

### FEAT-10 Google on Profile

**Priority:** low · **Kind:** missing feature · **Found:** 2026-11-11

**What is missing.** Signing in with Google works ([C2.7.8](../concepts/C2-backend.md#c278-signing-in-with-google)), but Profile says nothing about it. A user who made the account with a password cannot link Google from there (they can only by signing in with Google with the same, verified, address), nor unlink it; a user who signed up with Google does not see that they have no password, and learns to set one only from Forgot password.

**Options.**
- A) An "Accounts" card on Profile: Google linked or not, with Link (the same `/auth/google/redirect`, with the signed-in user linked instead of a new one) and Unlink (refused while there is no password, or the account would have no way in); "Set a password" for an account without one, sending the reset email.
- B) Only the information: "Signed in with Google", and "no password yet" with the link to set one.

**Recommended.** B before the app opens to other users (phase 2); A when Apple sign-in arrives, when choosing between two providers makes Link and Unlink worth it.

### FEAT-11 Videos of an exercise

**Priority:** low, phase 2 · **Kind:** feature · **Found:** 2026-11-12

**What is missing.** The videos of [D2.5](../design/D2-decisions.md#d25-photos-and-videos) and [D1.4.5](../design/D1-ui.md#d145-exercise-editor): up to 2 per exercise, 30 s and 100 MB each, converted by a queued job with ffmpeg (already in the Docker image) to 720p H.264 without audio, with a poster image, the original deleted; "Processing…" until the job ends; on the exercise's page, muted and looping, full screen on a tap. Photos are done; D1.8 puts video upload in phase 2.

**Options.**
- A) The same shape as the photos: `POST /api/exercises/{id}/videos`, a job of our own that runs ffmpeg (medialibrary's conversions make images, not videos), a `processing` state in the JSON, the panel's field for public exercises.
- B) Only the YouTube link, which already exists ([D1.4.5](../design/D1-ui.md#d145-exercise-editor)).

**Recommended.** A in phase 2; B until then.

### FEAT-12 Choose the sound at the end of a rest or a timed set

**Priority:** low · **Kind:** missing preference · **Found:** 2026-11-19

**What is missing.** The end of a rest, and a hold reaching its target, always play the same two 880 Hz beeps (`restOver()` in `lib/alarm.ts`), and the countdown before a timed set its fixed ticks (`countdownStep()`); Profile can only turn the sound and the vibration on or off (`timer_sound`, `timer_vibration`, [D3.3](../design/D3-data-model.md#d33-users-and-preferences)). In a loud gym, or with music in the earphones, a different tone may be the one that gets noticed.

**Where.** `lib/alarm.ts` (`restOver()`, `countdownStep()`, the tones they pass to `play()`); `WorkoutPreferences.tsx`; the users table, `UpdatePreferencesRequest`, `UserResource`, `User` in `api/auth.ts`.

**Options.**
- A) A few synthesised tones (two beeps, three rising beeps, a long tone, a bell made of two detuned oscillators), chosen in Profile with a ▶ to hear it; a new column `timer_tone` (string, default the current beeps) beside `timer_sound`, which stays the on/off switch. No sound files: nothing to precache, works offline.
- B) Audio files (mp3) in `public/`, precached by the service worker: any sound, but heavier, and `HTMLAudioElement` is less reliable than Web Audio on iPhones.

**Recommended.** A, in the same branch as [FEAT-13](#feat-13-the-volume-of-the-sound): both are columns of the preferences and both change `restOver()`. The ▶ in Profile is a user gesture, so it also unlocks audio for the page. Done when the chosen tone plays at the end of a rest and at a timed set's target, with a test of the preference saved.

### FEAT-13 The volume of the sound

**Priority:** low · **Kind:** missing preference · **Found:** 2026-11-19

**What is missing.** Every tone plays at a fixed gain of 0.25 (`play()` in `lib/alarm.ts`): too quiet over music for some, too loud for others, and the phone's own volume changes every other sound too.

**Where.** As [FEAT-12](#feat-12-choose-the-sound-at-the-end-of-a-rest-or-a-timed-set): `lib/alarm.ts`, `WorkoutPreferences.tsx`, the users table and its request, resource and type.

**Options.**
- A) A `timer_volume` column (0–100, default 50), a slider in Profile under the sound switch, mapped to a gain from 0 to 0.5 (50 is today's 0.25; above about 1 the tone clips). Saved with the account, like the other preferences.
- B) The volume kept in `localStorage`, per phone: right if the same account trains with a phone and a tablet, but the only preference that would not follow the account.

**Recommended.** A, with FEAT-12. The gain is relative to the system volume: the slider can make the beep quieter or louder than today, never louder than the phone allows, and an iPhone in silent mode may mute it; the preference's hint says so.

### FEAT-22 Progress by day of the plan

**Priority:** low · **Kind:** phase 2 · **Found:** 2026-11-30

**What is missing.** Comparing a plan's days is a matter of progress: how often each was done, how long it really takes against its estimate, when it was last done, and its volume over time. [D1.4.12](../design/D1-ui.md#d1412-progress) lists it among phase 2's sections of Progress, with no design yet.

**Options.**
- A) A section of Progress, "By day of the plan", for the active plan: a row per day with those numbers, and a chart of one day's volume.
- B) The same numbers on a plan's page, beside each day.

**Recommended.** A, with Progress's charts in phase 2: it needs the same history and charts, and a plan's page stays about the plan.

## BE

### BE-7 Sign-up says that an address is taken

**Priority:** low until the app is public · **Kind:** security · **Found:** 2026-11-26

**What is missing.** Signing up with an address that has an account answers 422 "The email has already been taken", so anyone can learn who uses the app, one address at a time (30 a minute per address, [C2.7.4](../concepts/C2-backend.md#c274-slowing-down-password-guessing)). Asking for a reset no longer tells ([C2.7.5](../concepts/C2-backend.md#c275-forgot-password)).

**Options.**
- A) Sign-up answers an address already taken as a new one: the same 201 and "Confirm your email" screen, with no account made and nobody signed in; the address's owner gets an email instead, "Someone tried to sign up with your address: if it was you, sign in, or reset your password". Possible now that a new account must confirm its address ([C2.7.10](../concepts/C2-backend.md#c2710-confirming-the-address)). The screen must then work without a session, and someone who mistyped their own address waits for an email that goes to its owner.
- B) Leave it: the limit per address slows a list down, and many apps answer the same way.

**Recommended.** A before opening the app to other users (phase 2); until then it is not deployed, so nothing is exposed. Done when signing up with a known address and with a new one give the same answer, the owner gets the email, and no session or account is made for the known one.

## DATA

### DATA-4 Weighted holds and carries have no fitting logging type

**Priority:** low · **Kind:** data model · **Found:** 2026-11-12

**What is missing.** Some of free-exercise-db's exercises are a weight held for a time or carried for a distance: Plate Pinch and Crucifix (held), Farmer's Walk, Yoke Walk, Rickshaw Carry and the sleds (carried). The import guesses them as weight and reps, which is wrong; but `time` and `distance` record no weight ([D3.6.3](../design/D3-data-model.md#d363-logged_sets)), so the list of corrected logging types leaves them out ([C2.14.6](../concepts/C2-backend.md#c2146-the-logging-types-corrected-after-the-import)). "Farmer's walk, 2 × 32 kg, 40 m" cannot be written.

**Options.**
- A) `time` and `distance` accept an optional `weight_kg`, as `reps` does for an added weight: a change to the rules of `SaveSessionRequest`, of the plan's sets and of workout mode's rows, no new column. Then the list of corrected logging types gains these exercises.
- B) Two new types, `weight_time` and `weight_distance`: clearer, but one more value in the enum, the migration's check, and every `switch` on the type in the frontend.
- C) Nothing: no current plan uses a weighted hold or carry.

**Recommended.** C until a plan needs one; then A, which keeps four types and reuses the optional weight that `reps` already has.
