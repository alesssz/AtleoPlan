# D1. UI design

How AtleoPlan looks and behaves, screen by screen. This is the reference for building the interface: a screen is built as described here, and a change to a screen's behaviour updates this page in the same commit ([P1.3](../project/P1-conventions.md#p13-documentation)). The decisions behind it (stack, languages, media limits, hosting) and their reasons are in [D2. Decisions](D2-decisions.md).

Terms used throughout: a **plan** is a workout plan (in Italian, *scheda*), made of **days** ("Day A – Push"), each holding **plan items** (an exercise with its sets, reps and rest); a **session** is one workout actually done, made of **logged sets**.

## Contents

- [D1.1 Overview](#d11-overview)
- [D1.2 Main user journeys](#d12-main-user-journeys)
- [D1.3 Information architecture and navigation](#d13-information-architecture-and-navigation)
- [D1.4 Screens](#d14-screens)
  - [D1.4.1 Sign-in and onboarding](#d141-sign-in-and-onboarding)
  - [D1.4.2 Home](#d142-home)
  - [D1.4.3 Exercise library](#d143-exercise-library)
  - [D1.4.4 Exercise details](#d144-exercise-details)
  - [D1.4.5 Exercise editor](#d145-exercise-editor)
  - [D1.4.6 Plan list](#d146-plan-list)
  - [D1.4.7 Plan details](#d147-plan-details)
  - [D1.4.8 Plan editor](#d148-plan-editor)
  - [D1.4.9 Workout mode](#d149-workout-mode)
  - [D1.4.10 Workout summary](#d1410-workout-summary)
  - [D1.4.11 History](#d1411-history)
  - [D1.4.12 Progress](#d1412-progress)
  - [D1.4.13 Sharing](#d1413-sharing)
  - [D1.4.14 Profile and settings](#d1414-profile-and-settings)
  - [D1.4.15 Admin panel (Filament)](#d1415-admin-panel-filament)
- [D1.5 Design system](#d15-design-system)
- [D1.6 States and edge cases](#d16-states-and-edge-cases)
- [D1.7 Responsive layout and accessibility](#d17-responsive-layout-and-accessibility)
- [D1.8 Release phases and open questions](#d18-release-phases-and-open-questions)

---

## D1.1 Overview

AtleoPlan builds workout plans out of a library of exercises, guides the workout while it is done, and logs weights and reps to show progress over time. It is multi-user from the start, with sharing and a possible paid tier later.

**Users**

| User | What they do | When |
|---|---|---|
| **Athlete** | Trains on their own: builds plans, logs workouts, follows progress | MVP |
| **Visitor** | Opens a shared plan from a link without an account; duplicates it after signing up | Phase 2 |
| **Coach** | Builds plans for others and sees their progress | Phase 3 |
| **Admin** | Manages the public exercise library and the users, in the admin panel ([D1.4.15](#d1415-admin-panel-filament)) | MVP |

**Languages:** Italian, English, Spanish and German from the start ([D2.4](D2-decisions.md#d24-languages)). Every text of the interface comes from translation files; none is written in a component.

**Design principles**

1. **Mobile-first, one hand.** At the gym the phone is used with one hand, often sweaty or with gloves on. Main actions sit in the lower half of the screen; tap targets are at least 48 px.
2. **Workout mode is the heart of the app.** Everything else prepares a workout or looks back at one. That screen must be the fastest and clearest of all.
3. **No typing during a workout.** Last time's values are filled in; a tap confirms a set, a +/− stepper corrects it.
4. **Works offline.** Every workout action is saved on the device first and synced later. The user never waits for the network.
5. **Readable from a distance.** Weight, reps and timer are large enough to read with the phone lying on the bench. Dark theme by default.
6. **Build on desktop, train on mobile.** Editing plans and exercises is comfortable on a large screen too; the editors work well on both.

---

## D1.2 Main user journeys

Five journeys cover the MVP; the third, the workout, is the one to get right first.

**1.2.1 I add an exercise to my library**

1. Exercises → **+** → new exercise form.
2. I enter name, muscle groups, equipment, description.
3. I upload a photo, or paste a YouTube link.
4. I save: the exercise appears in the library with a **Mine** badge.

**1.2.2 I build a plan**

1. Plans → **New plan** → name and goal (e.g. "Push Pull Legs").
2. I add days ("Day A – Push").
3. In each day, **Add exercises** opens the library in multi-select mode.
4. For each exercise I set sets, reps, rest and target load, and the type of each set (normal, warm-up, drop set, to failure). Two or more exercises can be joined in a superset.
5. I reorder by dragging and save.

**1.2.3 I train following the plan**

1. Home → the active plan's card suggests the day after the last one done ("Suggested: Day 2 · last time you did Day 1"); I start it, or tap another day.
2. One exercise at a time, with last time's values filled in.
3. One tap completes a set; the rest timer starts.
4. I can skip, swap or add an exercise on the fly.
5. At the end, a summary: duration, sets and reps, each exercise better or not than last time, records broken.

**1.2.4 I check my progress**

1. Progress → weekly overview (workouts, sets per muscle group, recent records).
2. I pick an exercise → chart of its estimated one-rep max and its session history.

**1.2.5 I share a plan**

1. Plan details → **Share** → a read-only link.
2. Whoever opens it sees the plan with its exercises and their media.
3. **Duplicate to my plans** gives them their own independent copy (an account is needed).

---

## D1.3 Information architecture and navigation

Five tabs at the bottom on phones (a sidebar on desktop): **Home · Plans · Exercises · Progress · Profile**. Workout mode is a full-screen view outside the tabs; the shared plan page is public and needs no sign-in; the admin panel is a separate area for admins only.

```
Public (no sign-in)
├── Sign in / Sign up / Forgot password
└── Shared plan ────────────────────────────→ Duplicate (needs an account)

App (signed in)
├── Onboarding (first sign-in only)
├── [Tab] Home
│   ├── Start suggested day / pick a day ──→ Workout mode ──→ Summary
│   └── Resume the session in progress
├── [Tab] Plans
│   ├── New plan ──→ Plan editor (details ──→ exercises, days as tabs)
│   └── Plan details
│       ├── Edit ──→ Plan editor (details | exercises tabs ──→ Library, select mode)
│       ├── ⋯ ──→ Archive / Restore, Export, Share (sheet), Delete
│       └── Start Day A ──→ Workout mode
├── [Tab] Exercises
│   ├── New exercise ──→ Exercise editor
│   └── Exercise details
│       ├── Edit / Duplicate as mine ──→ Exercise editor
│       └── Add to plan
├── [Tab] Progress · tabs: Overview · Exercises · Records · History
│   ├── Overview (with the active plan's days)
│   ├── Exercises ──→ Exercise progress
│   ├── Records ──→ Session details
│   └── History ──→ Session details
└── [Tab] Profile
    └── Account · tabs: Workout · App · About · Export data · Delete account

Admin (admins only, Filament)
└── Exercises · Translations · Media · Users
```

**Routes (React Router)**

| Route | Screen |
|---|---|
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Sign-in ([D1.4.1](#d141-sign-in-and-onboarding)) |
| `/s/:token` | Shared plan, public ([D1.4.13](#d1413-sharing)) |
| `/onboarding` | Onboarding ([D1.4.1](#d141-sign-in-and-onboarding)) |
| `/` | Home ([D1.4.2](#d142-home)) |
| `/plans`, `/plans/new`, `/plans/:id`, `/plans/:id/edit` | Plans ([D1.4.6](#d146-plan-list)–[D1.4.8](#d148-plan-editor)) |
| `/exercises`, `/exercises/new`, `/exercises/:id`, `/exercises/:id/edit` | Exercises ([D1.4.3](#d143-exercise-library)–[D1.4.5](#d145-exercise-editor)) |
| `/session/:id` | Workout mode, full screen ([D1.4.9](#d149-workout-mode)) |
| `/session/:id/summary` | Summary ([D1.4.10](#d1410-workout-summary)) |
| `/progress`, `/progress/exercises`, `/progress/exercises/:id`, `/progress/records` | Progress: Overview, Exercises and an exercise's progress, Records ([D1.4.12](#d1412-progress)) |
| `/progress/history`, `/progress/history/:sessionId` | History, Progress's fourth tab ([D1.4.11](#d1411-history)) |
| `/profile`, `/settings` | Profile and settings ([D1.4.14](#d1414-profile-and-settings)) |
| `/admin/*` | Admin panel, served by Laravel ([D1.4.15](#d1415-admin-panel-filament)) |

---

## D1.4 Screens

Fifteen screens, each with its purpose, content and actions. Workout mode (D1.4.9) also has a wireframe, being the most critical.

### D1.4.1 Sign-in and onboarding

- **Sign in / Sign up:** email and password; signing up also asks for a name and to repeat the password. Signing up then says "Check your email: we've sent an email to ann@example.com", with **Go to sign in** and **Wrong address? Start again**; nobody is signed in yet. The same answer whether the address is new or has an account, so the form tells nobody who uses the app: a new address gets the confirmation link, one with an account an email to its owner, "You already have an account", pointing to sign-in and Forgot password.
- **Continue with Google,** under both forms ([C2.7.8](../concepts/C2-backend.md#c278-signing-in-with-google)). A new address gets an account with no password (Profile's Account tab sends the link to choose one, as Forgot password does), in the language the app was showing. An address already registered with a password is linked to Google, its plans kept, but only when Google has verified the address. A refusal or a Cancel on Google's page comes back to the sign-in page with a message: cancelled, not verified, account disabled, or something went wrong. **Continue with Apple** waits for phase 2: the App Store requires it once an app offers any social sign-in, and AtleoPlan is a web app for now.
- **Confirm your email:** at every sign-in until the address of an account made with a password is confirmed, the app shows only this screen: "We sent a link to ann@example.com", **I've confirmed it**, **Send the link again**, and **Sign out** for a mistyped address. The link works in any browser, expires after 60 minutes, and opens the sign-in page with "Address confirmed" (or, signed in already, the app). Continue with Google and a password reset confirm the address too.
- **Staying signed in:** always on, with no checkbox: a phone at the gym must not ask for a password.
- **A password** has 10 to 64 characters, with an uppercase and a lowercase letter, a number and a symbol (a space counts), and holds neither the name nor the email address. While a new password is typed, a panel under it lists the rules, crossing each off as it is met, and a bar says how hard it is to guess (weak, fair, good, strong) with the reason when it is weak ("This is a commonly used password"): advice, which refuses nothing. Away from the field one line stays: the rules in a sentence, then how many are missing, or "Requirements met" and the strength. An eye at the end of each password field shows what was typed, hidden again on a second tap and when the form is sent, so the password manager still offers to save it; in production one seen in a data leak is refused, with a message under the field.
- **Forgot password** by email, in the language of the account: its link opens `/reset-password`, works once, and expires after 60 minutes. Opened where someone is signed in (an account made with Google asks for it on Profile, and opens it on the same phone), the page says that saving signs out here and everywhere, and does. The form answers the same whether the address has an account or not: "If an account uses this email, the link is on its way".
- **Google only, in production,** which sends no email ([D2.6](D2-decisions.md#d26-hosting)): the sign-in page shows Continue with Google alone, with "New here? Continue with Google creates your account"; no sign-up form, no Forgot password, and their addresses lead to the sign-in page. Profile's Account tab shows only Google ([C2.7.11](../concepts/C2-backend.md#c2711-google-only-passwords-off)).
- **Coming back:** after signing in, the user lands on the page they were trying to open.
- **Server unreachable:** "Can't reach the server" and **Try again**, never the sign-in form: the user may well be signed in.
- **Onboarding**, three skippable steps: language (preset from the browser), units (kg/lb), goal (strength, hypertrophy, general fitness), then start from a template plan or from scratch.

### D1.4.2 Home

- **Active plan card** at the top. Only one plan is active at a time ([D2.8](D2-decisions.md#d28-workout-rules)).
  - **A plan with a duration** says its week under its name ("Week 3 of 8 · started on October 5"). **From its last week on**, an amber box says it is ending ("The plan's last week: its 8 weeks end on November 29") or has ended, with three ways on: **+1 week**, **+2 weeks**, **+4 weeks** (within a year in all); **Close the plan**, which archives it and opens the plan list to choose the next; **Ignore**, remembered for that plan on every device, until a new duration or start brings the notice back. A duration is never a limit: nothing else changes past the end ([D3.5.1](D3-data-model.md#d351-plans)).
  - **The days as tiles,** two a row once the card has room (one under the other on a phone), each with its number of exercises and estimated minutes. An odd last day takes the whole row: three days are two side by side and one wide, never a row half empty. The **suggested day**, the day after the last one completed in the plan's order (back to the first after the last), carries **Suggested** and is chosen at first; the day done last says **Last time**. One tap on a tile chooses it.
  - **From seven days,** a menu at the top holds them all ("Day 10 · Suggested"), and only the chosen day shows, larger, with its numbers, between **the day before and the day after**, named only, which a tap chooses. The three keep one height whatever the names and marks: the chosen day's name on one line, the others' on two, cut with "…" and whole in the menu. They go round as the plan does: before the first day is the last. The card keeps one height however long the plan; comparing days belongs to Progress ([D1.4.12](#d1412-progress)).
  - Under them one large **Start Day 2**, the whole width: a tile never starts the day by itself, as one tap is too easy to make by mistake on a phone, and a workout started by mistake stays in progress until it is finished. The suggestion is only a suggestion: the choice is always the user's.
- **Install AtleoPlan,** on phones and tablets while the app can be installed: a neutral card, its download icon tinted lime as Profile's rows have theirs, the lime itself kept for Start and the session in progress; **Install**, and ✕ to close it for good in that browser (Profile still offers it, [D1.4.14](#d1414-profile-and-settings)). Under the session in progress, when there is one.
- **Session in progress** banner when a session was left open on this phone: Resume or Finish (with the same question as in workout mode, then its summary; or **Delete workout**, from the same question, and the banner goes). Start and Free workout are disabled meanwhile, with the reason.
- **The calendar:** when did I train. **Week · Month · Year**, with arrows back (none ahead of today) and **Today** beside them to come back; it opens on this month, titled with its name ("November 2026"); the week is titled "This week". An empty current week or month encourages the first workout. The week is a strip of 7 days, the month a table of weeks from Monday, the year twelve small months with a dot per day. A day trained is tinted and opens **that day's workouts in history**; in the year a month opens as a month, since a day there is too small for a finger. Under it one line for the span shown, how many and how long: "3 workouts · 2 h 15 min". No total of sets, nor volume: both add up unlike exercises ([D2.8](D2-decisions.md#d28-workout-rules)).
- **Once Home has the room** (about 900 px beside the sidebar: a computer's window, not a tablet) the plan's card and Free workout on the left, the calendar on the right, and **both columns end on one line**: the shorter one grows, the plan's card with Start at its bottom, the calendar with its line of numbers at its bottom. **The calendar keeps one height** whatever the view and the month (the tallest view's, a month always six weeks), so switching views moves nothing beside it.
- **Recent records:** the last 3 personal records broken ([D2.8](D2-decisions.md#d28-workout-rules)).
- **Free workout** shortcut (no plan): an empty workout, whose exercises are added on the way.
- No active plan: the empty state of [D1.6](#d16-states-and-edge-cases).
- Implemented: the card with the days as tiles, the suggested day, the day done last, the number of exercises and the estimated minutes, and Start; the banner with Resume and Finish; Free workout; the calendar and its numbers ([C1.18](../concepts/C1-frontend.md#c118-home)); the recent records, under both columns, shown once there is one ([C1.22](../concepts/C1-frontend.md#c122-progress)).

### D1.4.3 Exercise library

- **New exercise** at the right of the title ([D1.5 "Page header"](#d15-design-system)).
- Search bar fixed at the top, with **Filters** beside it and the source from 640 px; on phones the source sits under them and scrolls away. The search matches names in the user's language and their aliases ("bench" finds "Barbell bench press"; "panca" finds "Panca piana con bilanciere"). It asks the server once typing pauses.
- **Filters:** muscle group and equipment, used less often than the search, wait behind a **Filters** button (only its icon on phones) that opens a panel from the bottom; the button shows how many of the two are on ("Filters ②"), so a filtered list never looks like the whole library. In the panel, lists that open the phone's own picker (17 and 12 values are too many for chips), applied at once, with **Clear filters** and **Show exercises**. The source stays in sight as three buttons (All / Mine / Public), one tap to switch. The muscle filter matches the main muscles only.
- **Filters and search live in the address** (`/exercises?q=panca&muscle=chest`): Back returns to the same list, a reload keeps it.
- Row: thumbnail, name, main muscle, **Mine** badge for personal exercises. 50 rows at a time, then **Show more**.
- Implemented ([C1.14](../concepts/C1-frontend.md#c114-the-exercise-library-screens)); the select mode below, with the plan editor, as its picker window ([C1.16](../concepts/C1-frontend.md#c116-the-plan-editor)).
- **Select mode** (opened from the plan editor): a checkbox on every row and a bar at the bottom, "Add (3)". After a search, **Create «…»** under the list opens the exercise editor's form inside the window, the search as its name; the new exercise is the user's own and goes straight into the day ([C1.16.8](../concepts/C1-frontend.md#c1168-creating-an-exercise-from-the-picker)).
- **Search** looks in every language and ignores case, accents and dashes: "pull up" finds "Pullups", "trazioni" works in an English interface too ([D3.4.6](D3-data-model.md#d346-searching)).
- **+** creates an exercise.

### D1.4.4 Exercise details

- **Media at the top:** carousel of photos; the YouTube link, when there is one, opens the video on YouTube.
- Step-by-step instructions, muscles worked (main and secondary), equipment. Tips and common mistakes come later, when there is content for them ([D3.4](D3-data-model.md#d34-exercise-library)).
- **My history,** under what the exercise is: the best set ever, the last 3 workouts with it, each against the one before, and the link to its whole progress on Progress ([D1.4.12](#d1412-progress)). A section, not a tab: the page stays one scroll, and the charts are Progress's.
- Actions: **Add to plan**, **Edit** (only for my own exercises), **Duplicate as mine** (for public ones, to customise them: a copy with the photos, in my language, opened in the editor).
- **Add to plan** (the page's lime button, on every exercise): a window lists the plans not archived, then the chosen plan's days, each with how many exercises it has, "Already in it" when the exercise is there, and disabled when full (30). A day opens the plan's editor on that day, with the exercise at its end with three sets, not saved yet, and a line saying so. **New plan with this exercise** starts a plan with it in Day A ([C1.16.10](../concepts/C1-frontend.md#c11610-adding-from-an-exercises-page)).

### D1.4.5 Exercise editor

- Fields: name, description, instructions, main muscle, secondary muscles, equipment, logging type (weight × reps, reps only, time, distance). A form with sections (D1.5 "Forms with sections"): **The exercise** (name, description, instructions), **How it is logged**, **Muscles and equipment**, **Video**. The photos stay a card of their own under the form: each change to them is saved at once, not by the form's Save. **Cancel** and **Save** in the bar at the bottom, as in the plan editor.
- A personal exercise is written in the user's language only; public exercises get every language in the admin panel ([D1.4.15](#d1415-admin-panel-filament)).
- **Photos:** drag and drop or pick files, a progress bar for each, move earlier or later (the first is the cover), remove after a question; a failed upload stays with its reason, **Retry** and **Dismiss**. The limits are stated next to the field ([D2.5](D2-decisions.md#d25-photos)): JPEG, PNG or WebP, up to 10 MB, at most 5. On the edit page, each change saved at once. A new exercise gets its photos after Create, which opens its edit page at the photos, with "Exercise created" and **Go to the exercise** under them.
- **YouTube link,** in the Video section, with a preview: videos are not uploaded ([D2.5](D2-decisions.md#d25-photos)).

### D1.4.6 Plan list

- One card per plan: name, number of days, last used, **Active** and **Shared** badges. All the same height: the goal's line is kept, empty, when there is none.
- The active plan is always first.
- **New plan**; a **Templates** section with public plans to duplicate.
- **New plan** and **Import plan** at the right of the title ([D1.5 "Page header"](#d15-design-system)); on phones Import plan shows only its icon, with its name as a tooltip and for screen readers.
- **Import plan**, outlined beside New plan, opens a window: what file it wants (one saved by a plan's **Export**, D1.4.7, ending in `.atleoplan.json`), and that the plan arrives as a new one, changing nothing; **Choose the file**. The file is looked at on the device first: too big (over 1 MB), not JSON, not a plan, or a plan from a later version of the app is said in the window, and nothing is sent. A plan shows a preview, "Calisthenics · 3 days · 23 exercises" and the file's name, with **Import** and **Choose another file**. After Import, the new plan's page opens saying "Plan imported", with the exercises that were not here and are now the user's own, by name.
- Archived plans behind a filter of their own.
- "Last used" reads "Used 3 days ago", from the plan's latest finished workout.
- Implemented, except Templates and the Shared badge (phase 2); Import plan included ([C1.15](../concepts/C1-frontend.md#c115-the-plan-screens), [C1.15.6](../concepts/C1-frontend.md#c1156-a-plan-as-a-file-export-and-import)).

### D1.4.7 Plan details

- Header: name, goal, notes, author (when duplicated from someone else); for a plan with a duration, where it stands: "Week 3 of 8 · started on October 5", "8 weeks (2 months) · starts with its first workout", "… · starts on December 1", "… · ended on November 29".
- **Set as active** on a plan past its end asks "Start Push Pull Legs again?": **Start again from today** (a new first day), **Keep the dates**, or **Not now**.
- **Actions in the card,** on the title's row: **Set as active** (replaces the current active plan; not on an archived plan), **Edit**, and **⋯** with the rare ones, **Archive** (or **Restore**), **Export**, **Delete** in red, which asks first (D1.5 "Buttons and actions"). The notes are in the card too. Phase 2 adds **Share** and **Duplicate** to the menu.
- **Days as tabs** filling the row up to **Start Day A – Push**, the page's one lime button, for the open day; on a phone Start goes under the tabs, the whole width. **From seven days** a menu instead, between **‹** and **›**, with "8 of 14" beside it: fourteen tabs would each end as "Day 1 – …". The arrows go round, as the plan does. Start keeps the width of the longest day's label (at most 320 px, then "…"), so neither the tabs nor the menu change width from day to day. Under them, "3 exercises · 7 sets · about 25 min" (the estimate Home gives), then the exercises with sets × reps and rest ("4 × 8–10 · 90 s"), warm-up sets counted apart ("+ 2 warm-up"). Supersets are joined by a coloured bar on the side.
- **Export** saves the plan as a file, `<name>.atleoplan.json`: its days, exercises, sets and notes, and a description of each exercise it uses (no photos), so that **Import plan** can rebuild it on another server, finding each exercise there or creating it ([D3.5.8](D3-data-model.md#d358-the-plan-file)). Meant first for moving a plan written on the development server to production.
- The open day is in the address, `?day=2`.
- Implemented: Edit, Set as active, Archive (and Restore), Delete, Export, and Start on each day; Share and Duplicate come in phase 2 ([C1.15](../concepts/C1-frontend.md#c115-the-plan-screens)).

### D1.4.8 Plan editor

- **Two steps as tabs** at the top, **① Plan details** and **② Exercises**, to move between in any order, so the plan's details and the days' exercises are not mixed on one long page. A numbered line, not pills, so they are not mistaken for the days' tabs under them; a red dot marks a step with an error. **Cancel** and **Save** (lime, the editor's one) are in the bar at the bottom, the same in both steps, with **Discard changes** beside them once something changed (D1.5 "Buttons and actions"):
  1. **The plan's details:** name, goal, notes; **Duration**, both optional: how long, as chips like Home's days (**No set duration**, **1 month**, **2 months**, **3 months**, that is 4, 8 and 12 weeks, and **Other**, which shows a field of weeks, 1 to 52: the common lengths in sight, any other typed), and the first day, a date field, left empty to be set by the plan's first workout; **Number of days** (1 to 14) and a name for each day (new days are named "Day C", "Day D"…). Fewer days removes the last ones; when one of them has exercises, a dialog asks first.
     A form with sections (D1.5 "Forms with sections"): **The plan** (name, goal, notes), **Duration**, **Days**.
  2. **The exercises:** the days as tabs filling the row up to **Add** (the library, for the open day); on a phone **Add exercises** goes under the tabs, the whole width, so three days keep their names whole, and under the open tab that day's exercises. A tab with an error carries a red dot. From seven days the same menu as on the plan's page, a day with an error saying "needs fixing" in it.
  - The open tab is in the address (`?day=2`), as on the plan's page: the phone's Back button goes from the exercises to the details, and moving from tab to tab does not stack up in the history.
  - Days are not reordered in the editor: the number of days adds or removes them at the end, and an exercise moves to another day from its own row.
- Each exercise is a row with a drag handle; a tap expands its parameters: sets, reps (one value or a range, "8-10"), or seconds, or metres, as the exercise is logged; rest, target load, notes. The load is the weight lifted, held or carried, so a timed or distance exercise has it too; a bodyweight one has none, its added weight chosen during the workout. The **RPE** (a target effort from 1 to 10) only for those who want it: a switch in Profile, off by default; an exercise with an RPE already set shows it anyway.
- **Set types:** each set of an exercise has a type: **normal**, **warm-up (W)**, **drop set (D)**, **to failure (F)**. The default is normal, shown as the set's number; a tap on it opens a list of the four, each with its letter, its name and a line on what it means, and the one chosen shows its letter in place of the number. A list in words, not a tap cycling through the letters: the letters mean nothing to someone who does not know them already.
- **Supersets** come from a selection: each row of a day with two exercises or more has a tick; once something is ticked, a bar under the list says how many, with **Clear selection** and **Join in superset (2)**, which needs two. Nothing to tick, no bar: a button always in sight for a rare action would only take room.
- **As fast as possible:** an exercise counted in reps (push-ups, sit-ups, squat jumps) has a switch, **As fast as possible**: its reps become a fixed amount, "50", and the time taken is the result, timed in workout mode. On the plan's item, not on the exercise: the same push-ups are done for reps on one day and for time on another, and stay one exercise with one history. The exercise's line says "1 × 50 · as fast as possible · 90 s", the switch's own words.
- **On a wide screen,** in the second step, two columns once the step is 56rem wide (a laptop; not a tablet held sideways, D1.5 "Breakpoints"): the library on the left, kept in sight, and the open day on the right. A row's **+** adds its exercise to the open day at once, a check marks those already in it; **Add** and its window are then not needed. A tap rather than dragging across: the day's order is set by dragging inside it.
- The draft is saved automatically; **Discard changes** goes back to the last saved version.
- Opened from an exercise's **Add to plan** ([D1.4.4](#d144-exercise-details)), the editor starts on the chosen day with the exercise already added at the end.
- Implemented ([C1.16](../concepts/C1-frontend.md#c116-the-plan-editor)): the two steps, days as tabs, exercises from the library's select mode in a window, or from the library's column on a wide screen, dragged by a handle (dnd-kit, mouse, finger and keyboard), the list of set types and the RPE switch ([C1.16.9](../concepts/C1-frontend.md#c1169-set-types-and-the-rpe-field)), supersets, the draft kept in the browser.

### D1.4.9 Workout mode

Full screen, no tab bar, and the screen stays on (Wake Lock API).

```
┌────────────────────────────────────┐
│ ✕   Day A – Push          ⏸  Finish│
│     32:15                          │
├────────────────────────────────────┤
│ ●●●○○○  exercise 3 of 6            │
│                                    │
│ [img] Barbell bench press          │
│       4 × 8–10 · rest 90 s         │
│       Note: shoulder blades back   │
│                                    │
│ #    Last     kg     reps     ✓    │
│ W    40×10   [40]   [10]      ✔    │
│ 1    80×8    [80]   [ 8]      ✔    │
│ 2    80×8    [80]   [ 8]      ✔    │
│ 3    80×7    [80]   [ 8]      ○    │
│ F    75×8    [80]   [ 8]      ○    │
│ + Add set                          │
│ ┆ Up next: Lateral raise  3 × 12 ┆ │
├────────────────────────────────────┤
│ Rest  01:12     −15   +15    Skip  │
├────────────────────────────────────┤
│ ← Previous                  Next → │
└────────────────────────────────────┘
```

- **Without kg:** a bodyweight exercise (pull-ups, dips, push-ups; logged as reps) shows **Reps** and a **+kg** column for added weight, left empty for the body alone. On a weighted exercise the kg may be left empty too, for a set done without weights. "Last" writes `+10×6` for added weight, `12` for the body alone.
- **A weight held or carried:** an exercise logged by time or distance has a **kg** column too, before the seconds or metres, left empty for none: a plank or a run leaves it as "–", a plate pinch holds 20 kg for 45 s, a farmer's walk carries 32 kg for 40 m. "Last" and history write such a set "32 kg · 40 m".
- **"Last" column:** what I did in that set last time. The kg and reps fields are filled with the target or with last time's values. On a phone, an exercise logged by time leaves it out, as a race does, for the room ▶ and its two fields need: last time's values are in the fields, and the stopwatch shows Last time.
- **Set types:** the first column shows the set's number, or its type letter (W, D, F); a tap opens the same list as in the editor. **Warm-up sets count neither for volume nor for records.**
- **Timed sets: the stopwatch.** An exercise logged by time (a 30-second dead hang) has a **▶** before ✓. It opens the stopwatch, **docked at the bottom** where the rest bar goes, not over the screen: the sets stay in sight above it, the one being timed with a lime ring. It starts with **a few seconds to get ready**, "Get ready 5, 4, 3…", with a tick on the last three and a different tone at the start, so putting the phone down and getting into position is not counted; **Start now** skips them. Five by default, changed in Profile (none, 3, 5, 10, 15, 30). Then, in it, the set and the exercise, the time, large, and **Last time** under it. A hold with a target (the seconds in the set's field, the plan's or last time's) **counts down the time left** with a shrinking bar, ticks on its last three seconds as the countdown before it does, and at the target it **stops by itself** with the end-of-rest signal, writes the target into the set and ticks it, which starts the rest; with no target it counts up until Stop. **Pause** stops the count and **Resume** takes it up again, the pause not counted; **Stop** writes the time into the set and ticks it, which starts the rest, and the set's ✓ does the same; **Cancel** throws it away. While it runs every ▶ is disabled, so a second one never replaces a time. It keeps counting with the screen off, as the rest does, and a hold whose target passed meanwhile is found stopped at its target. Docked rather than full screen, so the table, the notes and what comes next stay in sight during the set.
- **Times as people read them.** A time is kept in seconds but written as a time: "45 s" under a minute, "2 min" for whole minutes, **"14:30"** otherwise, as the stopwatch shows it, never "870". The same in the row, the Last column, history and a plan's targets; the column is titled **Time**. The stepper types seconds, and its title adds the clock: "Seconds · 14:30". Rests stay in seconds, "90 s".
- **As fast as possible: a race.** An exercise the plan marks so has, in each row, the **reps** (the fixed amount, 50) and the **seconds**, then ▶ and ✓; no Last column, for room: last time's time is in the seconds' field, the time to beat. The stopwatch says "Set 2 · 50 reps" and **To beat 1:12**; past it, "0:14 over" and the bar in red, with no signal: reaching the time is not the goal there. **Stop**, or ✓ at the last rep, saves the reps and the time together. Last time is the last time done **the same way**: 3 × 15 for reps is no time to beat. History writes the set "50 in 1:12", and the same reps in less time is better.
- **A tap on ✓** completes the set and starts the rest timer. A tap on a number opens a large stepper from the bottom of the screen, with every field of that set: ±2.5 kg (the weight step is a setting), ±1 rep, ±5 s, ±10 m, and a box to type in; a weight taken down to 0 becomes empty, the body alone.
- **Rest timer:** a bar fixed at the bottom with −15 s, +15 s, Skip. At the end, a vibration and a sound; a notification when the app is in the background. When the exercise on screen is done, it names the next one: "Up next: Lateral raise".
- **Up next:** under Add set, a reminder with the next exercise's photo, name and what the plan asks. Only a reminder: a tap does nothing, moving on is the bottom bar's job. The next exercise is the first after this screen (after a whole superset) with sets left, or else the first from the top with sets left; none on the last, where Finish workout waits.
- **How to do it:** a tap on the exercise's photo (with a small ⓘ) or on its name (dotted underline) opens a panel from the bottom with what its page in the library shows: equipment, photos, muscles, steps, description, video. The workout stays behind it, and it works offline: the exercise was copied with the workout.
- **Navigation:** swipe or arrows between screens, an exercise or a whole superset each; a tap on the dots, one per screen, opens the full list to jump to one.
- **Supersets: one screen, read by round.** A superset is done as rounds: "30 s dead hang + 5 pull-ups, 3 rounds" is hang → pull-ups → rest, three times. Its screen, under the plan's lime bar and "Superset · 3 rounds", shows its exercises' headers (photo, name, what the plan asks, the menu), side by side from the tablet up, then the rounds. **Only the round in progress is open**, outlined: each exercise's set in order, its name beside the row (above it on a phone), "Then rest 90 s" closing it. The rest starts only after the round's last exercise. In it **the set to do next** is outlined, and after a tick the screen scrolls to it. The other rounds are **one line each**, "Round 1 ✓ 30 s · 5"; two or more in a row, all done or all to do, merge into one, "Rounds 1–3 ✓". Every line and every title bar is one large target, with an arrow saying it opens or closes. A tap opens a line, to correct it: one round as its card, a merged line as one compact block with every round's rows, each named "Round 2: Pull-ups", without the rests in between; the title bar closes it again. The round in progress closes too, into a line of its own outlined in lime, "Round 2 · in progress", never merged with the others. A round finished closes by itself as the next opens. A round opened stays open only as it was: done rounds unticked one by one go back to lines "to do", merged with the others to do, and a round to do opened ahead closes once done. **The same with the exercises**: from three, a phone shows their headers as one line, "3 exercises: Pull-ups · Dips · Plank", which opens. The rows have no column titles: each value carries its unit ("5 reps", "+10 kg", an empty "+kg"), and the Last column, titled in place, shows from the tablet up. An exercise with no set left, or skipped, has no turn: with 3 sets of A and 4 of B, the fourth round has only B. **Add round** adds a set to each exercise. Each exercise's sets one table under the other read as "all of A, then all of B"; one exercise per screen, with **Next: B** to tap, hid B, a timed one included, until the tap.
- **Exercise menu** ("⋯" beside the name, a panel from the bottom with rows as wide as the phone): **swap** (the library's picker filtered by the exercise's main muscle; one tap; the same sets with the new exercise's own last time, the plan's reps but not its weight; only before a set is ticked), **skip** (the next screen opens, unless a superset partner on this one still has sets; its sets not ticked no longer count; **Do it after all** takes it back, as does ticking one), **add a note** (sent with the exercise), **watch the video** (when it has one).
- **Live records:** a set that beats a record ([D2.8](D2-decisions.md#d28-workout-rules)) shows, as it is ticked and offline too, a line under it: a trophy, **New record** and the records' names ("New record · Estimated one-rep max · Heaviest weight"), green, without a pop when motion is reduced. A second set at the same weight shows nothing more; a heavier one does. The records come with last time at Start.
- **Like an app:** the top bar, the rest timer and Previous / Next stay put; only the middle scrolls, when an exercise is longer than the screen. The whole width of the window, on a laptop too, with the side margins of the other pages: 20 px on a phone, 32 px on a tablet, 48 px on a laptop. Buttons as in the rest of the app: lime for Finish workout only, outlined for the other actions.
- **Finishing:** **Finish** at the top, outlined, at any moment, to stop early; **Finish workout**, lime (as wide as the bottom bar on a phone, its own width on a larger screen), takes Next's place on the last screen or once every set is ticked. One lime button at a time. A confirmation says how many sets were done and that the sets not ticked will not be saved.
- **Deleting a workout in progress:** under the Finish confirmation's two answers, **Delete workout**, in red. A second question says nothing will be saved, not even the sets ticked; **Delete** then forgets the workout and opens the plan's page (Home for a free workout), **Back** returns to the first question. Nothing is sent: a workout reaches the server only when finished. The same in the banner of a workout left open.
- **Add set** is a row closing the table of sets; **Add exercises** a pill on the right of the dots, beside the workout's exercises. Both rare in a planned day, so out of the way, but in plain sight: the app's outlined buttons, as Previous and Next, with a lime ＋. **Add exercises** opens the library's picker; the exercises chosen are added at the end, with last time's sets. A free workout (from Home) starts with none: the screen then shows only Add exercises and Cancel workout.
- **Removing what was added.** A set or an exercise added by hand during the workout can be removed again; what comes from the plan cannot (it can be skipped, or its sets left unticked), so the plan's day is always there whole. A set: **Remove this set** at the bottom of its stepper, one tap. An exercise: **Remove from workout**, red, last in its menu, after a question saying its sets go with it, ticked ones included. In a free workout everything was added, so everything can be removed, except an exercise's only set (the exercise is removed instead).
- Closing with ✕ pauses the session; Home and the plan's page offer to resume it.
- **Pausing without leaving:** **⏸** beside the clock, for a phone call, a machine taken, a long break. Nothing counts while paused: the clock stands still, greyed and pulsing as the stopwatch's, and so do a rest in progress (no beep during the call) and a running stopwatch, its countdown included. A bar above the others says "Workout paused", with **Resume**, which takes everything up where it was. Ticking a set, ▶ or the stopwatch's own Resume end the pause too, since that is training. The pause survives a reload or closing the app; Resume on Home's banner ends it.
- All of this works offline ([D1.6](#d16-states-and-edge-cases)).
- Implemented ([C1.17](../concepts/C1-frontend.md#c117-workout-mode)): Start on a plan's day, the "Last" column, one-tap sets, set types, the rest timer with −15 / +15 / Skip, beep and vibration, supersets, Previous, Next and the dots, the screen kept on, ✕ pausing with Resume on Home and on the plan's page; ⏸, pausing without leaving ([C1.17.13](../concepts/C1-frontend.md#c11713-pausing-without-leaving)); the column titles above the sets, the sets numbered from 1 after the warm-ups; Finish and Finish workout; Add exercises and the free workout; the stepper and the exercise menu ([C1.17.7](../concepts/C1-frontend.md#c1177-the-big-stepper-and-the-exercises-menu)); the list of set types and the docked stopwatch, with its countdown and holds that stop at their target ([C1.17.8](../concepts/C1-frontend.md#c1178-the-stopwatch-of-a-timed-set)); times as "14:30", Up next and How to do it ([C1.17.10](../concepts/C1-frontend.md#c11710-times-up-next-how-to-do-it)); the workout kept on the phone and queued at Finish until the backend has it. live records ([C1.17](../concepts/C1-frontend.md#c117-workout-mode)). Waiting: the background notification ([FEAT-3](../project/backlog.md#feat-3-workout-mode-and-home)); the arrows stand in for the swipe; supersets on one screen ([C1.17.3](../concepts/C1-frontend.md#c1173-the-workout-and-its-reducer)).

### D1.4.10 Workout summary

- Under the title, the plan and when, as history writes them: "Push Pull Legs · Thursday 19 November 2026 · 11:01–12:07".
- Duration, exercises completed, total sets and reps, warm-up sets excluded. No total volume: it adds up unlike exercises and counts nothing done with the body alone ([D2.8](D2-decisions.md#d28-workout-rules)).
- Records broken, highlighted.
- **Each exercise against the last time it was done:** better, the same, lower, or first time, with its best set beside last time's ("82,5×8 · last time 80×8"), and the count in one line ("2 better · 1 same"). The rule per way of logging is in [D2.8](D2-decisions.md#d28-workout-rules). An exercise with weights also shows its own volume. In the summary the list of exercises is folded under the count, closed at first, above the questions and Save: one tap slides it open.
- How did it feel (1–5) and free notes.
- **Save** and **Delete session**.
- Works offline: its numbers come from the copy of the workout kept on the phone; only the comparison needs the server.
- Implemented: the four numbers (time, exercises, sets, reps), each exercise against last time, the feeling and the notes, Save and Delete, then Home ([C1.19](../concepts/C1-frontend.md#c119-the-summary-and-history)). The records broken, under the numbers, worked out on the phone as in workout mode.

### D1.4.11 History

- Progress's **History** tab ([D1.4.12](#d1412-progress)). Sessions by date, grouped by month. Above them, a filter by date, **From** and **To**, each the phone's own date picker: a span of days, one day (the same date twice), from a day on or up to a day; how many workouts it holds is said under it, and ✕ clears it. A day tapped on Home's calendar opens history filtered on that day. A row is short: the day in a box at its start, weekday over number ("Mon / 30"), the day's name and the plan, then when it started and ended and its sets, "18:05–19:12 · 12 sets"; the duration reads from the times, and the rest is on the workout's page. That page gives the date and the same times above its title. One left open and finished on another day shows the end's date too ("23:30 – 20 Nov, 8:10"): true, and the duration beside it still says how long the training was. Times are the device's, in the user's language ("6:05 – 7:12 PM" in English).
- **Session details**, editable: **Edit** on the title's row, **Delete** behind ⋯ (D1.5). Edit opens the workout drawn as workout mode draws it: each exercise a card with its photo, small capital column titles, a row per set with its type and its values in large centred fields, typed rather than stepped, and a bin where workout mode has ✓. Fix a wrong weight, remove a set too many, **Add set** (it repeats the last one's values; a skipped exercise gets an empty one), change the feeling and the notes. Cancel and Save in the bar at the bottom. Save marks what cannot be saved (a required value empty, a number out of range) and sends nothing; otherwise the whole workout goes again, as the summary's Save does, and offline it waits on the phone: the workout's page shows the change at once and says whether it was saved or will be sent. Exercises are not added or removed here.
- Implemented: the list by month, 20 at a time; a workout's page with its numbers, the records it broke, the feeling and the notes, each exercise against the last time before it and its sets, Delete; Progress's History tab ([C1.19](../concepts/C1-frontend.md#c119-the-summary-and-history)). The filter by date, also from a day of Home's calendar ([C1.19.4](../concepts/C1-frontend.md#c1194-history-pages-from-the-server)).; editing a past workout ([C1.19.5](../concepts/C1-frontend.md#c1195-editing-a-past-workout)).

### D1.4.12 Progress

- **Four tabs at the top,** as Profile's, each with its own address, so a reload or Back keeps it: **Overview** (`/progress`), **Exercises** (`/progress/exercises`), **Records** (`/progress/records`), **History** (`/progress/history`, [D1.4.11](#d1411-history)). One page would grow too long to scan, and a sixth place in the bottom bar does not fit a phone. A tab shows once its screen exists.
- **Overview,** short enough to read without scrolling much. Weeks start on Monday in the device's time zone, as on Home's calendar.
  - **This week:** how many workouts and how many minutes, and the **streak**: weeks in a row with at least one workout, this week counting once it has one.
  - **Recent records:** the last 3 broken, as on Home; none before the first.
  - **The last 12 weeks** as bars: workouts per week, with their minutes.
  - **Sets per muscle group,** this week: the working sets (warm-ups excluded) of the exercises where it is a primary muscle. Sets rather than kilograms: they add up across exercises, and count the body alone ([D2.8](D2-decisions.md#d28-workout-rules)).
  - **The active plan's days,** at the bottom, one row each: how many times it was done, when last, and its real duration on average against its estimate, each number named ("8 times · 3 days ago", then "62 min" over "on average · estimate 55 min": two bare numbers side by side are not read at a glance). Which day is skipped, which runs long: comparing the days is the point, so they sit together. Durations, not volumes ([D2.8](D2-decisions.md#d28-workout-rules)).
- **Exercises,** short however long the history. With an active plan, its exercises day by day as in the plan (one column on a phone, two or three side by side wider, a row's days as tall as each other and the last row shared out whole, as Home's days), each with how its last workout went ("↑ Better"), one never done greyed out with "Not yet"; then **Other exercises done**, which opens every exercise done. That list, also the tab with no active plan: one line each, no photo, ordered by **Most done**, **Latest** or **A–Z**, filtered by main muscle from a select beside them ("Chest (3)": a row of seventeen pills runs off the screen), 15 at a time; wider, a table of exercise, muscle, last time, workouts and how the last went. A search looks through every exercise done. One opens its progress (`/progress/exercises/:id`):
  - a chart over time of the measure that fits how it is logged: weight × reps, the estimated one-rep max; reps, the reps, and the added weight when there is one; time and distance, the longest, and the weight held or carried; reps done as fast as possible, the shortest time. Periods: 1 month / 3 months / 1 year / all;
  - the best set, and its records;
  - the volume per workout, for exercises with weights;
  - the most reps done at each weight, as a table;
  - its workouts, the latest first, each against the one before.
  
  Opened from Progress's Exercises tab, or from **My history** on the exercise's page ([D1.4.4](#d144-exercise-details)). The period is in the address, 3 months when none. Reps done both plainly and for time have a tab each.
- **Records:** the recent ones, then per exercise its current records ([D2.8](D2-decisions.md#d28-workout-rules)), named for how it is logged ("Heaviest added weight" for a pull-up, "Longest hold" for a plank), each with its value, the set behind it and its day, which opens that workout; the exercise with the latest record first, two cards a row when there is room, as tall as each other, an odd last one the whole row, the same search as Exercises, 15 at a time. Celebrated in workout mode and the summary as they are broken ([D1.4.9](#d149-workout-mode), [D1.4.10](#d1410-workout-summary)).
- **The estimated one-rep max** has an **ⓘ** beside it wherever it is named: the recent records on Home and Records, the Records tab's cards, an exercise's best set and chart, the records under a workout in the summary and history, workout mode's badge. A tap opens a small panel with one example, no definition: "If you do 100 kg × 8, you could do about 127 kg × 1 as your max." A tap, not a hover: a phone has none. In a row that opens a workout, the ⓘ sits above the row's link and opens only its panel.
- Later: body weight and measurements, with a chart (phase 3, [D1.8](#d18-release-phases-and-open-questions)).
- Implemented: the four tabs, the Overview with the active plan's days, an exercise's progress, the records, live in workout mode too ([C1.22](../concepts/C1-frontend.md#c122-progress)).

### D1.4.13 Sharing

- **Share sheet** (from the bottom): **Link active** switch, Copy link, Share (the phone's own share menu), QR code.
- **Public page:** the plan read-only, with its exercises and media and its author, in the visitor's language when the exercise has it; **Duplicate to my plans**. Without an account: sign up first, then the plan is duplicated automatically.
- The link can be turned off at any time.

### D1.4.14 Profile and settings

- Account details, **Sign out**, always on top. With workouts not yet sent, or one in progress, Sign out asks first: they stay on this phone, for the next time this user signs in here, and nobody else signed in on it sees or sends them. Profile picture and change password in phase 2.
- **The settings in four tabs** under the account, so the page stays short as settings grow: **Workout** (open by default, the most used), **App** (language, theme, installing the app), **Account** (how the user signs in), **About** (the server, and Administration for admins). The tab open is kept in the address (`/profile?tab=app`): a reload or Back keeps it. In every tab the rows sit in short titled groups, each a card, so the four look alike: App has **Display** and **This device**, Account **Sign-in**, About has **Server** and, for admins, **Administration**.
- **Sign-in,** in the Account tab: **Google**, Linked or Not linked (Continue with Google on the sign-in page links it), its password Google's own, which nothing here changes; **AtleoPlan password**, named so, Set, or for an account made with Google none yet, with **Send the link**: Forgot password's email, since Forgot password is for visitors, saying where it went; saving the password signs out every device, as a reset does. Linking and unlinking Google on Profile come with Apple sign-in (phase 2), when there is a choice of providers.
- **Language:** Italian, English, Spanish, German, saved on the account with the theme, so both follow the user to other devices. Numbers and dates follow it: `82,5 kg` in Italian, Spanish and German, `82.5 kg` in English.
- Preferences, saved on the phone first and sent when the server can take them, so a change made offline is kept: units kg/lb, default rest, the countdown before a timed set, stepper weight step, timer sound, its tones and volume, and vibration, the RPE field of the plan editor, theme (dark / light / system). All built: language and theme in the **App** tab; the nine read by workout mode and **RPE in plans** in the **Workout** tab, in short titled groups, each a card: **Weights** (unit, step), **Timers** (default rest, countdown), **Sound and vibration** (the switch, then the end of a rest's sound among 12 and the countdown's among 5, each heard when chosen or with ▶, and the volume, a share of the phone's, all greyed out with the sound off), **Plans** (RPE). Switches stay on their label's line on phones too; a Select moves under it ([C1.13.4](../concepts/C1-frontend.md#c1134-preferences-on-the-account)). The sound and the vibration also mark the countdown before a timed set and the end of a hold. The unit cannot change while a workout is in progress, and changing it sets the step that suits the new unit (2.5 kg, 5 lb).
- **Install the app**, in the App tab's **This device**, and on Home on phones and tablets: **Install** opens the browser's own window where it has one (Chrome, Edge, Samsung Internet); elsewhere a window with the three steps of its menu, the item to tap in bold: the Share menu's on an iPhone or an iPad (any browser there; if its Share menu has no such item, Safari's), the ⋮ menu's in Firefox on Android. Nothing once installed, nor where the browser cannot install (Safari or Firefox on a computer). Installed, the app opens from its icon, without the browser's bars ([C1.21](../concepts/C1-frontend.md#c121-opening-with-no-network)).
- **Administration**, for admins only: a group with **Open** in the About tab, the admin panel in a new tab ([D1.4.15](#d1415-admin-panel-filament)).
- **Export my data** (JSON or CSV) and **Delete account**: required by the GDPR once the app is public.

### D1.4.15 Admin panel (Filament)

The admin area at `/admin`, served by Laravel with Filament, for admins only. It is not part of the React app and follows Filament's own look.

- **The way in:** Profile's **Administration** group, in its About tab, for admins; or the address itself. Its login page takes an email and a password, or **Continue with Google**, for an admin who has no password.
- **In the admin's language,** the one chosen in the app; Filament's own texts come translated.
- **Exercises:** list, search and filters like the library, plus a filter of the languages still to review and one of the source; create, edit, delete and restore public exercises, the ones imported from free-exercise-db included ([D2.3](D2-decisions.md#d23-exercise-library)). Never deleted for good, and personal exercises never shown.
- **Translations:** one tab per language with name, other names, description and steps; under each translation, the English original, folded, to compare with; a **Reviewed by a person** switch per language clears its **Machine translated** flag.
- **Media:** the photos of public exercises, uploaded, put in order and removed on the edit page; the list shows the first one's small copy.
- **Users:** list, role (user / admin), disable an account, which signs it out at once; never on the admin's own account.

- Implemented ([C2.8](../concepts/C2-backend.md#c28-admin-panel-filament)). Phase 2: exercises proposed by users for the public library, to approve or reject.

---

## D1.5 Design system

Built on shadcn/ui over Tailwind: colours are CSS variables (tokens), so the dark and light themes only change values. The values below are a starting point; they live in `frontend/src/index.css`, and [C1.8](../concepts/C1-frontend.md#c18-styles-and-theme) maps each token to its Tailwind classes.

**Colours (tokens)**

| Token | Use | Dark (default) | Light |
|---|---|---|---|
| `background` | App background | #0B0B0F | #FFFFFF |
| `surface` | Cards, sheets | #16161D | #F4F4F6 |
| `primary` | Main actions, completed set | #C6F432 (lime) | #5A7A00 |
| `timer` | Rest timer (named `timer`, not `accent`: shadcn/ui's `accent` is the background of hovered items) | #38BDF8 | #0284C7 |
| `success` | Personal record | #22C55E | #15803D |
| `warning` | Offline, sync pending | #F59E0B | #B45309 |
| `destructive` | Delete | #EF4444 | #B91C1C |
| `muted` | Secondary text, "Last" values, warm-up sets | #8A8A99 | #6B6B78 |

**Typography**

- Font: **Inter**; numbers with fixed-width digits (`tabular-nums`), so timers and weights do not jump.
- Scale: 12 / 14 / 16 (body) / 20 / 24 / 32 (headings) / 48 (timer and numbers in workout mode).

**Spacing and shapes**

- 4 px grid; standard spacing 8 / 12 / 16 / 24 / 32.
- Corner radius: 12 px cards, 8 px buttons and inputs, full for chips and badges.
- Tap targets at least 48 × 48 px; 56 px for workout mode's buttons.

**Key components**

| Component | Where | Notes |
|---|---|---|
| `ExerciseListItem` | Library, plan editor | Thumbnail, name, muscle, badge; a variant with a checkbox |
| `ExerciseMedia` | Exercise details, workout mode | Photo carousel and YouTube link, loaded lazily |
| `MuscleChip` | Filters, details | One colour per muscle group (built as `MuscleChips`: lime for the main muscles, grey for the others, on the exercise's page and in How to do it) |
| `PlanDayTabs` | Plan details and editor | Scrolling tabs |
| `PlanItemRow` | Plan editor | Drag handle, expandable parameters |
| `SetTypeSelect` | Plan editor, workout mode | Set number or W / D / F; a tap opens the list of types, in words |
| `StopwatchPanel` | Workout mode | Stopwatch of a timed set, docked at the bottom: the time, a bar to the target, Pause, Stop, Cancel |
| `ExerciseInfoSheet` | Workout mode | "How to do it": the exercise's photos, muscles and steps, in a panel from the bottom |
| `UpNextCard` | Workout mode | A reminder of the next exercise under the sets; not a button |
| `SupersetGroup` | Editor, workout mode | Coloured side bar joining the exercises |
| `ActivePlanCard` | Home | The plan's days as tiles, the suggested one chosen, one Start |
| `FormSection` | Plan editor, exercise editor | A section of a form with sections: title and purpose on the left, fields on the right |
| `FormActions` | Plan editor, exercise editor | The form's bar at the bottom: Cancel, Save |
| `FillTabsList` | Plan's page, plan editor, Home's calendar, Profile | Tabs that share their row |
| `DayTabs` | Plan's page, plan editor | A plan's days: `FillTabsList`, or from seven days a menu between ‹ and › |
| `DropdownMenu` | Plan's page | The ⋯ menu of rare actions |
| `AppSelect` | Every select but a set's type | A 48 px field; with a mouse its list in the app's style, on a touch screen the phone's own picker |
| `SetRow` | Workout mode, session details | Type · Last · kg · reps · ✓ |
| `NumberStepper` | Workout mode | Large number with −/+, configurable step |
| `RestTimer` | Workout mode | Fixed bar, −15 / +15 / Skip, vibration |
| `PRBadge` | Workout mode, summary, progress | Trophy icon + kind of record |
| `ProgressChart` | Progress, exercise details | Line over time, period filters |
| `ShareSheet` | Plan details | Link, QR code, native share |
| `SyncIndicator` | Beside the logo on phones, bottom of the sidebar | Offline state, pending changes, what the server refused |
| `EmptyState` | Every list | Illustration, one sentence, main action; a "Coming soon" badge and a disabled action while the feature is missing |

**Visual style: energetic**

The look of a sports app, chosen over a minimal or a "glass" style: the lime is the star, on a near-black background. The ingredients, and where they live in `frontend/src` ([C1.8](../concepts/C1-frontend.md#c18-styles-and-theme)):

- **Glow.** Soft colour fading into the background behind every page: lime from the top, the timer's blue from the top right (`body` in `index.css`). Lime halos around what matters: the logo, the main button, the current tab (`glow-primary`).
- **Gradient borders.** A 1 px border that is lime at the top-left and fades out (`border-glow`), with 24 px corners, marks **the page's subject: one card per page**. It works because it is rare: on every card nothing would stand out. Home, a dashboard, has two (the active plan and the calendar); Plans, the active plan in the list; a plan's page, the block with its name, state and actions; an exercise's page, what it is (equipment, muscles, logging type); the summary and a past workout, their numbers; Progress, the latest workouts; workout mode, the exercise on screen when alone (a superset's headers have none, or its screen would have several); sign-in, its form; Profile, its header; an empty state, itself. Lists, forms and editors have none: they are tools, and other cards keep the plain border.
- **Heavy type.** Titles are extra-bold or black, with tight letter spacing. Above a page title, where it adds something, sits an **eyebrow**: one or two words in small lime capitals with wide spacing (today's date on Home and on a past workout, "Edit plan" above the plan's name, "Workout finished"). Never the section's name, which the navigation already shows (see "Page header" below). One word of Home's greeting is painted with a lime gradient (`text-gradient-primary`).
- **Big numbers.** Counters are black-weight with same-width digits (`tabular-nums`).
- **Brand.** The mark is a **heavy italic A with a tick cut out of it**, dark on a lime tile; beside it the wordmark Atleo**Plan**, "Plan" in lime (`components/brand/Brand.tsx`). The A is the name's initial, the tick the app's own gesture (a set done, one tap), the slant forward the movement; the weight matches the black, tight titles of the app. One mark everywhere, the browser tab included (`public/favicon.svg`, lime on dark); the tick's cut is wide enough to stay open at 16 px. The drawings at full size are in [`docs/design/brand/`](brand/). The logo sits in the sidebar, at the top of the page on phones, and above the sign-in forms. Set aside: an athlete with arms raised (small, it reads as a figure, not as an A), and marks too close to existing brands (two rising chevrons, near Strava's; an A in a shield, near Angular's).
- **Navigation.** The current tab sits in a lime "pill" (phones); the current sidebar link has a glowing lime bar on its left edge.
- **Motion, short and optional.** Each page fades in while rising 8 px (300 ms); the server's "connected" dot pulses. Both are switched off with the device's reduced-motion setting ([D1.7](#d17-responsive-layout-and-accessibility)).
- **Main actions** are 48 px tall, bold, and glow when enabled (`Button size="xl"`).

**Buttons and actions**

The same rules on every screen, so a button looks and sits where its kind is expected:

1. **One lime button a screen,** its main action: **Save** in an editor, **Start** on Home and on a plan's page. Everything else is outlined, or a menu.
2. **Secondary actions are outlined buttons** (Cancel, Archive, Add), never plain text: plain text is for links that go somewhere ("← All plans").
3. **Rare and destructive actions go behind ⋯** (`DropdownMenu`, a menu under its button), Delete in red and asking first, unless it is the only action. Workout mode, a phone held mid-set, uses a panel from the bottom instead (`ExerciseMenu`), with rows as wide as the screen.
4. **Tabs fill their row** (`FillTabsList`), each as wide as the others, up to the actions that belong to what they show, which keep their width on the right (Start beside the days, Add beside the editor's days). Below 6rem a tab stops shrinking and the row scrolls; a long name ends with "…" and is whole in its tooltip. A fixed set of four, which must never scroll (Profile, Progress), sizes each tab to its name instead, and only the longest is cut on the narrowest phones. Tabs that would always be cut short become a menu: a plan's days from seven (`DayTabs`), as Home's card does.
5. **A page's actions sit on the title's row** ("Page header" below): creating something, New exercise, New plan.
6. **A form's actions are one bar at the bottom** (`FormActions`): Cancel outlined, then Save lime, on the right, every button 48 px high. It stays in sight while the form scrolls, above the phone's tab bar; inside a window, at its bottom. The same in every editor, so Save is where the thumb expects it.

**Forms with sections**

A form that creates or changes one thing, ends with **Save** and has more than one group of fields (the plan editor's first step, the exercise editor) is made of sections (`components/FormSection.tsx`):

```
The plan        Name [............]  Goal [............]
The name you    Notes [..............................]
see on Home.
────────────────────────────────────────────────────────
Duration        [None] [1 month] [2 months] [3 months] [Other]
Optional…       First day [05/10/2026]
```

- **Title and what the section is for on the left, its fields on the right,** once the form is 48 rem wide; one column below. The form's own width decides (a container query), so the same form lays itself out on a page and inside a window (the exercise form in the plan editor's picker). The width goes to explanations, instead of fields stretched across it.
- **Sections are separated by a line,** with no card of their own; the form's actions follow, in their bar (rule 6 above).
- **Not for** forms of two or three fields (signing in, password reset), nor for settings saved one by one (Profile, with its own rows: an icon, a label and a control), nor for lists edited in place (the plan's exercises).

**Page header**

Every page opens with the same block (`components/PageHeader.tsx`), kept short so the content starts high on a phone:

```
Exercises                     [+ New exercise]
The exercise library: public exercises and your own.
```

- **The title** (24 px on phones, 30 px from 640 px) and, **on its row at the right, the page's main actions**: New exercise, New plan and Import plan. When both do not fit (a long plan name, a narrow phone), the actions move to a row of their own rather than squeeze the title. A secondary action shows only its icon on phones.
- **The description** under it, one sentence in small muted text (14 px).
- **No eyebrow repeating the section** ("LIBRARY" above "Exercises"): the tab bar or the sidebar already says where the user is. The eyebrow stays where it says something new (Visual style above).
- 24 px under the header.

Why so compact: on a 360 px phone, an eyebrow, a title, a description and a row for the New button take about 220 px, three of those lines saying where the user is, and three stacked filters about 220 px more, which pushes the first exercise to the middle of the screen. This header takes about 115 px and the library's filters about 100 (sums of the Tailwind classes' sizes, not measured on a device). Set aside: a round floating **+** button on phones (more room still, but it covers a corner of the list) and a large title that shrinks to a bar while scrolling (the first screen keeps its empty space, and needs animation and a fixed bar).

---

## D1.6 States and edge cases

Every screen handles five states: empty, loading, error, offline and syncing.

**Empty states** (a sentence and the main action, never a blank page)

| Screen | Message | Action |
|---|---|---|
| Home without an active plan | "You don't have an active plan yet" | Create a plan · Pick a template |
| Plans | "Create your first plan" | New plan |
| Exercises, "Mine" | "No personal exercises yet" | New exercise |
| Search with no results | "No exercise for «…»" | Create «…» as a new exercise |
| Progress | "Finish your first workout to see your progress" | Start a workout |
| An exercise's history | "You haven't done this exercise yet" | — |

**Loading**

- Skeletons (grey shapes) in place of the content, never a full-page spinner.
- Content being replaced (a search typed, a filter changed): the old content stays, dimmed, and a small spinner turns where the request started, on the right of the search box, from the first key.
- A button whose request is running (Save, Sign in, Delete, Start, Show more…): a spinner in place of its icon, and it cannot be pressed again until the answer. Every wait has a sign: a screen that does not change looks frozen ([C1.20](../concepts/C1-frontend.md#c120-showing-that-something-is-loading)).
- Optimistic updates: completing a set or reordering an exercise updates the screen at once; the server call follows.
- Media: a blurred thumbnail until the full file has loaded.

**Errors**

- Network errors: a toast at the bottom with **Retry**.
- Validation errors: a message under the field, in the user's language ("Add at least one set").
- Failed media upload: the thumbnail stays, with an error icon, **Retry** and **Delete**.
- Shared link turned off or unknown: a page of its own, "This plan is no longer available".

**Offline and sync**

`SyncIndicator` sits beside the logo on phones and at the bottom of the sidebar from 640 px (its icon alone up to 1024 px, as the navigation's): a coloured pill, each state an icon and a text, so the colour is never alone:

| State | Looks like | Meaning |
|---|---|---|
| Synced | Nothing shown | Everything is saved on the server |
| Offline | Amber pill, crossed cloud + "Offline", and how many changes wait as a small number | No network; workouts and settings are saved on the phone |
| Server offline | The same with a crossed server + "Server offline" | The network is there, the server does not answer: treated as offline |
| Pending | Amber pill, cloud + "3 changes to send", a spinner in place of the cloud while sending | Online, waiting or sending |
| Error | Red pill, alert + "Not saved"; a tap lists what the server refused, its day, date and why, with **Try again** | The server refused a change; it stays on the phone |

**A tap on the pill lists what waits** in a window, "Not sent yet": the settings changed on this phone as one **Settings** row, then each workout as history shows it, its day (or Free workout), its plan, date and length, a line on when they will go, and what can be tried now: **Check again now** for Server offline, **Send now** when online, nothing offline, where nothing can be tried until the network returns. One window for the three states: it stays open while the state moves between them (a send that finds the server gone becomes Server offline, a server that answers becomes Send now), and closes by itself when the queue empties. **A try by hand that changes nothing says so, with its time**, so a second try is seen too: "Tried at 10:42:15: the server is still not answering. The app tries again by itself every 10 seconds." Server offline opens the window even with nothing waiting ("Nothing waiting."), as the place for that line; Offline with nothing waiting is not a button.

**By itself,** the app sends at opening, when the network returns, within 10 seconds of the server's return (it asks the server that often while it is away), and every 30 seconds while changes wait with the network and the server there (after a server error). A refusal is not retried: it would fail the same way.

**While offline or with the server offline,** an amber banner above every page says it at length: "You are offline: workouts stay on this phone and are sent as soon as you are back online" (or "The server is not answering: … as soon as it is back"). It names the workouts; settings changed meanwhile wait on the phone too, and are sent with them. Other changes made meanwhile (plans, exercises) are not saved yet. Not in workout mode, which works on the phone anyway; its summary says where the workout went. Screens opened before show what they last showed, server or not.

**When the app sends by itself** (at opening, when the network or the server returns, or after a tap on the pill), the warning disappears with no other sign, so the same banner says "Sending 1 workout to the server…" while it runs, grey with a spinner, then "Sync done: 1 workout saved on the server." in lime with a check, for 6 seconds. Not after Finish or the summary's Save: their own page already says where the workout went, and a second message after every workout would be noise. Sync is automatic: workouts have their UUID and the request is idempotent, so sending them as soon as possible has no risk, while waiting for a tap would leave them on the phone for anyone who forgets.

- **Works offline:** all of workout mode; plans and exercises already opened; cached history; the photos of the active plan's exercises (downloaded ahead).
- **Does not work offline** (buttons disabled, with the reason): creating or editing exercises ([D3.2](D3-data-model.md#d32-rules-for-every-table)), uploading media, creating share links, searching the public library beyond the cache.
- **Conflicts:** sessions never conflict (each has a UUID created on the device, [D2.7](D2-decisions.md#d27-offline-and-sync)). For a plan edited on two devices the last change wins, with a warning: "This plan was changed somewhere else".

---

## D1.7 Responsive layout and accessibility

**Breakpoints**

| Width | Layout | Notes |
|---|---|---|
| < 640 px (phone) | Tab bar at the bottom, one column | The reference layout |
| 640–1024 px (tablet) | Compact sidebar with icons | Lists in two columns |
| > 1024 px (desktop) | Sidebar with labels | Pages in columns once their own room allows (below) |

- Workout mode always stays one column, centred, at most 480 px wide, desktop included.
- **Columns go by the page's own room, not by the window:** Home's two columns, the plan editor's library beside the day, Progress's grids, the forms' fields side by side. The sidebar gets its labels at 1024 px and takes 240 px, so a tablet held sideways (1024–1280 px) keeps one column where a laptop gets two; a narrow window on a large screen does too. The window's width decides only the frame: tab bar, sidebar, its labels.
- On iPhones, safe areas (notch, home bar) are respected with `env(safe-area-inset-*)`.
- Longer words in German and Spanish: buttons and tabs are checked in every language, and labels wrap or shorten instead of overflowing.

**Accessibility**

- Text contrast at least 4.5:1 (WCAG AA); the lime on the light theme is the one to check.
- Never colour alone: a record is an icon plus text, a completed set a tick plus colour, a set type a letter plus colour.
- Icon-only buttons always have a label (e.g. "Complete set 3"), shown as a tooltip too ([P1.2](../project/P1-conventions.md#p12-code)).
- The rest timer's end is announced to screen readers (`aria-live`).
- Dragging works from the keyboard too (dnd-kit supports it), with Move up / Move down as an alternative.
- `prefers-reduced-motion` is respected: no celebration animation for records when motion is reduced.
- Text scales: the layout holds up to 200% zoom.

---

## D1.8 Release phases and open questions

**Phase 1 — MVP (personal use)**

- Sign-in with email and password, and with Google
- Exercise library: public (imported, managed in the admin panel) and personal with photos
- Plan list, details and editor, with supersets and set types
- Workout mode with rest timer, last time's values and the suggested day
- Summary and basic history
- Offline workouts
- Four languages

**Phase 2 — Ready for other users**

- Progress charts and personal records
- Sharing by link and Duplicate
- Apple sign-in, onboarding
- Full settings, data export and account deletion
- Exercises proposed by users for the public library

**Phase 3 — Product**

- Coach and athlete profiles, assigned plans
- Body weight and measurements
- Multi-week programming (progression, deload weeks)
- PDF export of a plan
- Expo app for iOS and Android
- Subscription (Stripe through Laravel Cashier)

**Open questions**

- [ ] Show users a "machine translated" note on exercises not yet reviewed, or keep the flag for admins only?
- [ ] Template plans: who writes the first ones, and how many?

---

← [S1. Setup](../start/S1-setup.md) · [Contents](../README.md) · [D2. Decisions](D2-decisions.md) →
