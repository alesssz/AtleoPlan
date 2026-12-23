# H3. Frontend: how to

Recipes for the React app: a new page, data from the API, a form, tests, translations, packages, the browser's tools and a real phone, shadcn/ui components. The architecture they fit into is [C1. Frontend](../concepts/C1-frontend.md); the backend side of an endpoint is [H2](H2-backend.md).

## Contents

- [H3.1 Before you start](#h31-before-you-start)
- [H3.2 A new page](#h32-a-new-page)
- [H3.3 Data from a new endpoint](#h33-data-from-a-new-endpoint)
- [H3.4 A form that saves](#h34-a-form-that-saves)
- [H3.5 Testing a page](#h35-testing-a-page)
- [H3.6 Translations](#h36-translations)
- [H3.7 Adding an npm package](#h37-adding-an-npm-package)
  - [H3.7.1 A vulnerable package deep in the tree: overrides](#h371-a-vulnerable-package-deep-in-the-tree-overrides)
- [H3.8 Checking in the browser](#h38-checking-in-the-browser)
  - [H3.8.1 Phone, tablet and desktop widths](#h381-phone-tablet-and-desktop-widths)
  - [H3.8.2 Phone screens](#h382-phone-screens)
  - [H3.8.3 The README's screenshots](#h383-the-readmes-screenshots)
  - [H3.8.4 The app with no network](#h384-the-app-with-no-network)
  - [H3.8.5 Installing the app](#h385-installing-the-app)
- [H3.9 A shadcn/ui component](#h39-a-shadcnui-component)
- [H3.10 When something goes wrong](#h310-when-something-goes-wrong)
- [H3.12 A chart](#h312-a-chart)
- [H3.13 A value kept on the phone](#h313-a-value-kept-on-the-phone)
- [H3.14 The app's icon](#h314-the-apps-icon)
- [H3.11 Commands at a glance](#h311-commands-at-a-glance)

---

## H3.1 Before you start

- **The frontend runs on the host,** Node 24 (`.nvmrc`), not in Docker: `make start` brings up the backend and Vite at http://localhost:5673. Vite proxies `/api`, `/sanctum`, `/storage` and `/auth/` to Laravel.
- **Where each piece goes** ([C1.2](../concepts/C1-frontend.md#c12-folder-structure)): pages in `pages/`, requests and hooks in `api/`, components of one area in `components/<area>/`, logic worth testing in plain `.ts` modules next to them, texts in `i18n/locales/`, routes in `router.tsx`, tests next to what they test.
- **On Windows, start the terminal or the editor from a path with an upper-case drive letter** (`D:\`, not `d:\`): otherwise Vitest loads itself twice and every test file fails with "Vitest failed to find the runner".

---

## H3.2 A new page

1. `src/pages/ThingPage.tsx`, exporting `ThingPage`, with a `PageHeader` (main actions in `actions`; no `eyebrow` that repeats the section's name) and its content; an `EmptyState` when there is nothing yet.
2. Its texts under `pages.thing` and a group of its own, in the four locale files ([H3.6](#h36-translations)).
3. A route in `src/router.tsx`, inside the frame's `children` (behind `RequireAuth`); full-screen pages are siblings of `AppLayout`.
4. A main section also gets an entry in `components/layout/nav-items.ts`: both navigations follow.
5. Check it at the three widths, in both themes and in two languages ([H3.8](#h38-checking-in-the-browser)).

---

## H3.3 Data from a new endpoint

1. **The backend** endpoint and its test ([H2.2](H2-backend.md#h22-an-endpoint-that-reads)).
2. **`src/api/thing.ts`**: the types of the answer (mirroring the Resource), a `thingKeys` object, `fetchThing(…, signal)` with `requestData<T>()` (`request<T>()` when the answer carries more than `data`), and `useThing()`. The language goes in the key whenever the server translates the answer, as its last part; one thing's key gets a `detailOf(id)` prefix for a delete to remove. Dates go in the query string through `spanParams()`.
   The answer is kept on the phone with the rest of the cache: when a later change adds a field the screens read without a default, raise `CACHE_VERSION` ([C1.12](../concepts/C1-frontend.md#c112-typescript-conventions)).
3. **In the component:** `const thing = shownData(query)`; `Loading` or `SkeletonRows` while `isPending`, the data whenever `thing` is defined, and `LoadError` (`query={query}`; for a page of one thing, `notFound` with the way back) only when it is not: a refresh that failed for want of a server keeps the last answer on screen ([C1.6](../concepts/C1-frontend.md#c16-server-data)). Not `isError` / `isSuccess`, which hide the saved answer behind the error.
4. **A list read in pages:** typed `Paginated<Thing>`, `useInfiniteQuery` with `getNextPageParam: nextPageOf` and `placeholderData: keepPreviousData`, **Show more**, and the old rows dimmed while new ones load ([C1.20](../concepts/C1-frontend.md#c120-showing-that-something-is-loading)).
5. **Filters or an open tab** live in the address (`useSearchParams`, `replace: true`), and a value read from it is validated before use.

---

## H3.4 A form that saves

Copy `src/pages/LoginPage.tsx` ([C1.13.3](../concepts/C1-frontend.md#c1133-anatomy-of-a-form)):

1. **A zod schema** built by a function taking `t`, its messages in the four locale files; the values' type derived from it.
2. **`useForm` with `zodResolver`**, a `FormField` per field, `noValidate` on the `<form>`.
3. **A mutation** in `src/api/` (`request(path, { method, body })`) that invalidates the keys it changes, broadly.
4. **`showRequestError`** in `onError` (or around `mutateAsync`), with the server's field names as the form's, and a `FormBanner` for `errors.root`.
5. **The submit button** `pending={mutation.isPending}`.
6. **A form shaped differently from the API** (a text per line for a list, a select whose "none" is `''`) converts in a plain module (`exercise-form.ts`), tested alone.
7. **The same rules as the backend:** the limits, lengths and formats in zod match the Form Request's.

---

## H3.5 Testing a page

- **Render the real routes with a fake API:** `fakeApi({ 'GET /api/thing': ok(thing) })` and `renderRoutes(routes, '/thing')` from `src/test/auth-helpers.tsx`, the data from the `test*()` builders of `src/test/` ([C1.13.6](../concepts/C1-frontend.md#c1136-testing-a-screen-with-the-api)); `sentBody(fake, path)` reads what was sent. An exact query string as a key (`'GET /api/sessions?status=finished&page=2&per_page=20'`) wins over the bare path.
- **Use the page as a person would:** `userEvent`, queries by role and accessible name (`getByRole('button', { name: 'Save' })`), `findBy…` for what appears after an answer.
- **A fake that changes with the server:** when an action changes the server's state, the answers read a variable the action's answer sets, or the page sees a server that contradicts itself.
- **Plain modules** (reducers, conversions, formats) are tested as functions, with the moment passed in.
- **Prove a test can fail:** break the line it guards, see it fail, put it back. A test that still passes is checking something else.
- **Traps of the queries:**
  - an accessible name joins inline texts **without spaces** ("4Good" for `<span>4</span><span>Good</span>`): give the control an `aria-label`;
  - `getByText` reads an element's **own** text, without its children's: match a fragment with a regular expression;
  - `URLSearchParams` escapes brackets (`filter%5Bmuscle%5D`): compare with `decodeURIComponent(path)`;
  - `Intl` unit names differ between Node and the browser ("52 min" / "52 mins"): assert the number, not the unit's spelling;
  - jsdom has no layout: dnd-kit measures zero, so test the action a drag dispatches, not the drag.
  - jsdom has no `matchMedia`, so an `AppSelect` is the mouse's list, not a `<select>`: its options exist only while it is open. Pick one with `choose(user, select, 'Chest')` and read them with `optionsOf(user, select)` (`src/test/select-helpers.ts`); the closed field's text is the value.
- **What jsdom lacks** (`ResizeObserver`, pointer capture, `scrollIntoView`) is stubbed in `src/test/setup.ts`; a new Radix component may need one more.

---

## H3.6 Translations

1. Add the key to `en.json` first, then `it.json`, `es.json`, `de.json`, in the same place.
2. `make typecheck`: keys are typed from `en.json`, so a misspelt `t('…')` is an error.
3. `make fe-test`: `locales.test.ts` fails on a key missing in one language, an extra one, an empty one, or a `{{placeholder}}` dropped.

Values in a text: `"hint": "Numbers like {{weight}}"`, `t('…hint', { weight })`. Plurals: `_one` / `_other` with `count`. A highlighted word: `<Trans>` with a tag of our own. Spanish and German may start machine translated until someone checks them.

---

## H3.7 Adding an npm package

```sh
npm install package-name        # in frontend/; -D for development only
```

- **Commit `package.json` and `package-lock.json`.** Other clones run `make fe-install` after pulling, then restart `make dev`; until then Vite stops with `Failed to resolve import`.
- **Read `git diff package-lock.json`** before committing: what came in with it.
- **Never `npm audit fix --force`** (it can install older majors) and never `sudo npm`. `make audit` lists advisories without changing anything ([H5](H5-ci.md)).

### H3.7.1 A vulnerable package deep in the tree: overrides

When an advisory is in a transitive dependency whose parents do not accept the fixed version yet:

1. **Find it:** `npm audit`, `npm ls <package>` (npm counts every package on the path; `npm audit --json` shows the advisories themselves in `via`).
2. **Weigh it:** is it reachable in production, or only in development tools?
3. **Force the fixed version** in `package.json`, with the reason in a `"//"` field (JSON has no comments), scoped to the parent that needs it when one does:
   ```json
   "overrides": { "workbox-build": { "glob": "^14.0.2" } }
   ```
   Then `npm install`, `npm ls <package>`, `npm audit`, and read the lockfile's diff.
4. **Prove it still works:** `npm run lint && npm run typecheck && npx vitest run && npm run build`, and the tools that use the package on what they use it for (Workbox selects the files to precache with `glob`: `make fe-build` must still list them).
5. **An advisory with no fix** that is not reachable in production is dismissed on GitHub as "risk is tolerable", with a note.
6. **Plan the removal:** a backlog entry ([OPS-6](../project/backlog.md#ops-6-drop-the-glob-override)) to drop the override once the parents accept the fixed version. Then update the parents, remove the override, `npm install`, and look at what comes back with `npm ls <package>`: an old major version under another parent is fine when no advisory covers it (`gh api /advisories/<GHSA id>` gives the ranges affected).

**A global override also binds the packages added later.** A `minimatch` forced to 11 for every package makes `glob` 11, under `workbox-build`, find no file at all, and `npm install` says nothing: the build fails with "Couldn't find configuration for either precaching or runtime caching". Hence overrides scoped to their parent, as the project's one is.

---

## H3.8 Checking in the browser

- **Cookies:** `atleoplan-session` and `XSRF-TOKEN`. **Local storage:** the plan drafts and the workout in progress, under `atleoplan.*`.
- **TanStack Query Devtools** (development builds only): every query's key, state and data.
- **A 500** in the Network tab: the cause is in `backend/storage/logs/laravel.log`.

**Every screen,** before calling it done: in both themes, in at least two languages (Italian and German texts are longer), at the three widths.

### H3.8.1 Phone, tablet and desktop widths

| Width | What changes | Try with |
|---|---|---|
| under 640 px | Tab bar, one column | iPhone SE (375 px), iPhone 14 Pro Max (430 px) |
| 640–1024 px (`sm:`) | Icon sidebar | iPad Air (820 px) |
| from 1024 px (`lg:`) | Sidebar with labels | the window itself |

`make responsive` shows several widths side by side ([H3.8.2](#h382-phone-screens)). Device emulation also turns the pointer into a touch with no hover: a layout that breaks only there usually relies on hover.

### H3.8.2 Phone screens

Three ways to see the app of `make start` as a phone shows it. Each answers a different question:

| Command | The question |
|---|---|
| `make phone` | Does it work on a phone, in a phone's browser, by touch? |
| `make phone-mirror` | The same, while working at the computer |
| `make responsive` | Does the layout hold at every phone and tablet width? |

What they need is installed once, on the computer and on the phone ([Setup](#setup)).

#### The real phone: `make phone`

An Android phone on a USB cable opens the app in its own Chrome, at `http://localhost:5673`: `adb` forwards the phone's ports to the computer's (`adb reverse`): 5673 (the app, which passes the API's calls on), 4673 (the build of `make fe-preview`, [H3.8.4](#h384-the-app-with-no-network)) and 8500 (the admin panel).

- **Pros:** the phone's own browser, fonts and screen height (the address bar coming and going, the notch); everything only a phone does works: a real finger, the vibration and the beep at the end of a rest, the screen kept on.
- **Cons:** a cable and one phone at a time; Android only (an iPhone has no such forwarding); the forwarding ends with the cable, so `make phone` again after plugging back in.
- **Use:** `make start`, plug the phone in, `make phone` in another terminal, then `http://localhost:5673` in the phone's Chrome, or any of its browsers: the forwarding is the phone's, not one app's. `chrome://inspect/#devices` on the computer, *inspect* under the phone's tab, opens DevTools on that page.

**Why `localhost`, not the computer's address on the Wi-Fi.** Sanctum and Google's sign-in know only `localhost:5673`, and Vite listens only on the computer itself. And a browser treats a plain `http://192.168…` address as insecure: no screen wake lock and no service worker there, where `localhost` has them.

**For workout mode:** screen timeout at 15 s and a workout left alone for a minute (the screen stays on; not under `make phone-mirror`, which keeps it on by itself); a short rest with sound and vibration on; nothing under the notch or the gesture bar.

#### Its screen at the computer: `make phone-mirror`

`make phone`, then the phone's screen in a window on the computer (scrcpy), until the window is closed. A click is a tap, the wheel scrolls, the keyboard types into the phone, and the sound comes through the computer (Android 11 and later). The phone's screen stays on while it is mirrored.

- **Pros:** the real phone's checks without reaching for it; typing with the keyboard; the window beside the code and DevTools.
- **Cons:** the phone still on the cable; gestures through a mouse (a swipe is a drag, a long press a held click, two fingers none); Android only.
- **Use:** `make phone-mirror`. A phone that goes away while mirrored (the cable, a USB reset) ends it with a message: plug it back in and run it again. Chrome's incognito tabs stay black in the window: Android keeps them out of every screen capture.

#### Several sizes, no phone: `make responsive`

Responsively App draws the pages at several phone and tablet sizes side by side, and repeats a scroll or a click in all of them.

- **Pros:** no phone; every width of [H3.8.1](#h381-phone-tablet-and-desktop-widths) at once, so what wraps, gets cut or moves shows at a glance; screenshots of every size together.
- **Cons:** it is the desktop Chrome engine at a phone's size, not a phone's browser: no vibration, no wake lock, and its "iPhone" is a size, not Safari.
- **Use:** `make responsive` opens it on macOS and Linux; on Windows start it from the Start menu. Type `http://localhost:5673` in its address bar: it takes no address from the command line.

#### Setup

**On the computer, once:** `make phone-setup`, then a new terminal (in VS Code, restart the editor). It installs what is missing of `adb` (`make phone` and `make phone-mirror`), scrcpy (`make phone-mirror`) and Responsively App (`make responsive`), printing each command before running it. On macOS it needs Homebrew, on Windows winget; on Linux `sudo` asks for the password, and what comes from a GitHub release (checked against its SHA-256) goes under `~/.local`. By hand, the same is:

| | macOS | Linux | Windows |
|---|---|---|---|
| `adb` | `brew install --cask android-platform-tools` | Debian, Ubuntu: `sudo apt install adb android-sdk-platform-tools-common` (the second brings the USB rules), then `sudo usermod -aG plugdev $LOGNAME` and sign in again · Fedora: `sudo dnf install android-tools` · Arch: `sudo pacman -S android-tools` | `winget install --exact Google.PlatformTools`; if Windows does not recognise the phone, the USB driver from its maker ([Android's list](https://developer.android.com/studio/run/oem-usb)) |
| scrcpy | `brew install scrcpy` | the release archive from the [project's page](https://github.com/Genymobile/scrcpy/blob/master/doc/linux.md) (the `apt` and `snap` packages are old) · Arch: `sudo pacman -S scrcpy` | `winget install --exact Genymobile.scrcpy` (brings its own `adb`) |
| Responsively App | `brew install --cask responsively` | the AppImage from its [releases](https://github.com/responsively-org/responsively-app-releases/releases) | `winget install --exact Responsively.ResponsivelyApp` |

On Windows the phone commands run from Git Bash, not WSL, which does not see a phone on USB.

**On the phone, once.** Settings → About phone → tap **Build number** seven times (Developer options), then Settings → System → Developer options → **USB debugging** on. Plug it in, unlocked, and run `adb devices`: the phone asks "Allow USB debugging?". With "Always allow from this computer" ticked the permission stays, and `adb devices` lists the phone as `device`, not `unauthorized`.

**Accounts.** The phone and Responsively App each keep their own session: sign in with the demo account ([S1.5](../start/S1-setup.md#s15-first-start-the-docker-stack)) or any local one.

#### When it does not work

| Symptom | Cause, fix |
|---|---|
| `adb not found` or `scrcpy not found` after `make phone-setup` | The terminal was opened before the install: open a new one (in VS Code, restart the editor) |
| `No phone ready: error: no devices/emulators found` | A charge-only cable, USB debugging off, or no debugging driver on Windows. Or `chrome://inspect` holds the phone: untick its *Discover USB devices* |
| `No phone ready: … unauthorized`, and no question on the phone | Unlock it; or *Revoke USB debugging authorizations*, unplug, plug again |
| `No phone ready: error: more than one device/emulator` | Leave one plugged in |
| *This site can't be reached*, though the computer opens it | The cable was unplugged since `make phone`: run it again. Vite must listen on `127.0.0.1` (`server.host` in `vite.config.ts`): `adb reverse` does not reach `::1` |
| The sign-in fails on the phone | The address must be exactly `localhost:5673`, the one Sanctum knows |

**Not covered:** Safari on an iPhone, which would need an HTTPS tunnel.

### H3.8.3 The README's screenshots

The screenshots in `docs/screenshots/` show a demo account, never a real one: plans, names and history of real users are private ([P1.5](../project/P1-conventions.md#p15-a-public-repository)).

1. **The demo user:** in tinker, `User::firstOrCreate(['email' => 'ada@example.com'], ['name' => 'Ada', 'password' => 'password', 'locale' => 'en'])->forceFill(['email_verified_at' => now()])->save()`: an unconfirmed address cannot use the app. Then `make plans-demo` gives it the two example plans, Push Pull Legs active, with weeks of workouts up to yesterday; it gives them to every other user with no plans too.
2. **History to show:** the workouts `make plans-demo` wrote, so Home suggests the next day, Progress has its charts and records, and workout mode has last time's values. Run it on the day of the shots: the last workout is yesterday's.
3. **The shots:** Playwright, installed in a folder outside the repository (`npm install playwright`, `npx playwright install chromium`), signed in as Ada with `make start` running: phone screens at 390 × 844, desktop at 1280 × 800, `deviceScaleFactor: 2`, `colorScheme: 'dark'`, `locale: 'en-US'`, the viewport only, never the full page.
4. **The screens:** on the phone, Home; workout mode on the bench press, its two warm-ups and first set ticked so the rest timer runs; the bench press's page in Progress, scrolled so its chart clears the bottom bar. On the desktop, the active plan's editor on its Exercises step, the library beside the day.
5. **Workout mode in one browser context:** started from Home's Start and ticked in the same context, since a workout lives on the device until it is finished; another context opens it on "This workout is not on this device".
6. **Hide the TanStack Query Devtools button,** which only development shows: a style `[class*="tsqd"] { display: none }` added by `context.addInitScript()`. Blur the focused element before each shot, so a clicked tab shows no focus ring.
7. **Review each image** before committing.

### H3.8.4 The app with no network

The service worker exists only in the production build ([C1.21](../concepts/C1-frontend.md#c121-opening-with-no-network)), served by `make fe-preview` at http://localhost:4673, a port Sanctum knows too. Not on 5673: a worker registered there would keep answering in place of `make dev`.

1. `make fe-preview` (the stack up), sign in, open Home, a plan and the plans list.
2. DevTools → **Application**: under **Service workers**, `sw.js` *activated and is running*; under **Cache storage**, `workbox-precache-v2-…` with the build's files and `photos` with the active plan's; under **IndexedDB**, `atleoplan` → `query-cache` with the answers.
3. **Network → Offline**, then reload: Home, the plan and the list open as last seen, and **Start** opens workout mode, its photos and How to do it's included. A screen never opened says so, as with no server.
4. Offline, `/admin` and `/auth/google/redirect` fail as a page with no network does: they are Laravel's, never the React app.
5. **With nothing kept** (**Application → Storage → Clear site data**, then online once to install the worker again): offline, the app still opens, on "Can't reach the server", and goes on by itself when Offline is unticked.

After a new build the first reload still shows the old one (the worker swaps in the background); the next has it. On a phone, `make phone` and Chrome at `http://localhost:4673` ([H3.8.2](#h382-phone-screens)).

### H3.8.5 Installing the app

Also on `make fe-preview`: the manifest is in the production build only ([C1.21](../concepts/C1-frontend.md#c121-opening-with-no-network)).

1. DevTools → **Application → Manifest**: name, `standalone`, the three icons drawn, and no warning under **Installability**.
2. Profile → **App**: under **This device**, **Install**. The browser's window opens; once installed, the app opens in a window of its own and the row is gone there.
3. **The steps' window and Home's banner,** after step 2, in a tab of the browser: DevTools' device toolbar on an iPhone, then reload. It gives an iPhone's user agent and a touch screen, so Home shows the banner and **Install** opens the Share menu's steps. Not before installing: the computer's Chrome would still offer its own window, which **Install** opens first. ✕ closes the banner for good; **Application → Local storage**, `atleoplan.installBannerDismissed` removed, brings it back.
4. **On an Android phone,** `make phone` and Chrome at `http://localhost:4673`: the banner and the row, and the icon on the home screen, cut to the phone's shape. Not at once: Chrome there offers to install only after a tap and about 30 seconds on the site; they then show by themselves. Firefox there shows its menu's steps.
5. **Removing it,** to try again: `chrome://apps` on the computer (right click → Remove), or a long press on the phone's icon.

An iPhone cannot reach `localhost`, and Safari installs only from HTTPS: the real Share menu and the icon are checked once deployed ([OPS-3](../project/backlog.md#ops-3-deploy-to-the-free-server)).

---

## H3.9 A shadcn/ui component

```sh
npx shadcn add badge        # in frontend/
make fix                    # quotes and semicolons to our style
```

- **The file keeps shadcn's shape;** comments only on what we change ([C1.8](../concepts/C1-frontend.md#c18-styles-and-theme)).
- **Never overwrite our changed files:** a component that depends on `button.tsx` asks to overwrite it; answer no (`printf 'n\n' | npx shadcn add name`).
- **Touch sizes:** shadcn's defaults are for a mouse; use `size="xl"` (48 px) for main actions.

---

## H3.10 When something goes wrong

| Message or symptom | Cause | Fix |
|---|---|---|
| Every test file fails: "Vitest failed to find the runner" | The terminal started from `d:\` (Windows) | Start it from `D:\` |
| `Failed to resolve import "…"` after a `git pull` | A package added elsewhere is not installed | `make fe-install`, restart `make dev` |
| `Failed to resolve import "@/…"` for our file | Wrong path or case | Fix the name |
| `TS2345 … Did you mean …` on `t('…')` | A misspelt translation key | The suggested key |
| `has exactly the English keys` fails | A key missing in one language | Add it ([H3.6](#h36-translations)) |
| A Tailwind class with `[…]` does nothing | A `\'` inside the brackets: Tailwind reads the source as text | Use the other quotes |
| `Fast refresh only works when a file only exports components` | A function or constant exported from a component's file | Move it to a `.ts` module |
| The list does not update after saving | The mutation invalidates another key, or none | Invalidate the resource's root key |
| Old names after switching language | The language is not in the query key | Add it |
| 401 on every request | The session ended | Sign in again; check the cookies |
| 404 on `/api/…` | The route is missing, or the backend is down | `make artisan c="route:list --path=api"`, `make up` |
| `Port 5673 is already in use` | Another `make dev` is running (`strictPort`) | Close it |
| Photos 404 on `/storage/…` | No `public/storage` link on this computer | `make artisan c="storage:link"` |
| A page scrolls sideways on a phone, though the long names are truncated | A `grid` with no column template below `sm:`: its one column grows to the widest item | `grid-cols-1`, so the column is `minmax(0, 1fr)` |
| `make fe-preview` still shows the previous build | The page came from the old service worker; the new one took over meanwhile | Reload once more |
| `make fe-build` fails with "Couldn't find configuration for either precaching or runtime caching" | Workbox found no file: its `glob` under a `minimatch` forced for every package ([H3.7.1](#h371-a-vulnerable-package-deep-in-the-tree-overrides)) | `npm ls glob minimatch`: workbox-build's `glob` must be 14, and no override of `minimatch` for every package |
| A tab bar with no tab selected | `Tabs`' `value` matches no trigger | Validate the value read from the address |
| The editor brings back old changes | A draft kept from an earlier visit | **Discard changes**, or clear `atleoplan.planDraft.…` (one per plan and user) |
| `Found multiple elements with the role "button" and name "Save"` | The same control drawn twice | One of each: it confuses screen readers too |
| `target.hasPointerCapture is not a function`, `ResizeObserver is not defined` | jsdom lacks what a Radix component calls | Stub it in `src/test/setup.ts` |
| `"undefined" is not valid JSON` from `sentBody` | No call to that path sent a body | Check the path, and that the request was sent |
| `ReferenceError: vi is not defined` | `vi` not imported | `import { vi } from 'vitest'` |

Setup problems: [S1.10](../start/S1-setup.md#s110-troubleshooting).

---

## H3.12 A chart

1. **One file imports Recharts** and exports the chart as its default, so it can be split off: `components/thing/ThingChart.tsx`, like `WeeksChart`.
2. **The section around it** imports it with `lazy(() => import('./ThingChart'))` inside `<Suspense fallback={<Skeleton … />}>`, the skeleton the chart's height, so the page does not jump. The app's start never loads Recharts.
3. **Colours from the theme's variables** (`var(--primary)`, `var(--muted-foreground)`), which follow light and dark; never a hex. A bar's own colour comes from `shape`, as `Cell` is deprecated.
4. **The chart is `aria-hidden`,** and the same numbers are written beside it for screen readers (a `sr-only` list or table), never colour alone ([D1.7](../design/D1-ui.md#d17-responsive-layout-and-accessibility)). Tests read that list, with the chart mocked away (`vi.mock`): jsdom draws none, and a lazy Recharts slows the next test.
5. **Check it at a phone's width** ([H3.8.1](#h381-phone-tablet-and-desktop-widths)): labels that do not fit are thinned (`interval`), not shrunk.

---

## H3.13 A value kept on the phone

What must survive a reload goes in `localStorage`, per user ([C1.13.2](../concepts/C1-frontend.md#c1132-the-guards)):

1. **A key `atleoplan.<thing>`,** which `lib/owned-storage.ts` ends with the user's id. Once released it never changes: phones would lose what they keep under the old one.
2. **One module per kind of data,** next to its screens (`session-storage.ts`), or in `lib/` when more than one area needs it. It reads and writes with `readOwned()` and `writeOwned()`, never `localStorage` directly: they swallow a private window's or a full storage's errors.
3. **A value screens follow as it changes** (a queue, a badge) is a `createOwnedStore()`: hooks read it with `useSyncExternalStore(store.subscribe, store.snapshot)`.
4. **A test** stores, reloads with `load…()`, and checks another user sees nothing (`setDeviceOwner()`); `src/test/setup.ts` clears the storage between tests.

---

## H3.14 The app's icon

`public/favicon.svg` is the source: the mark of `components/brand/Brand.tsx` on the dark theme's background. The installed app's icons are PNG drawings of it ([C1.21](../concepts/C1-frontend.md#c121-opening-with-no-network)), made again whenever it changes:

1. For each icon, a page with no margin, the size of the icon, the SVG centred in it: `pwa-192.png` (192 px, transparent background, the SVG at 192), `pwa-512.png` (512, transparent, at 512), `maskable-512.png` (512, background `#0B0B0F`, the SVG at 400, so the mark stays inside the circle Android may cut), `apple-touch-icon.png` (180, background `#0B0B0F`, at 180: iOS fills transparency with black and rounds the corners itself).
2. Chrome draws each: `"Google Chrome" --headless=new --hide-scrollbars --default-background-color=00000000 --window-size=512,512 --screenshot=maskable-512.png page.html`.
3. Into `frontend/public/`, then [H3.8.5](#h385-installing-the-app). An installed app takes the new icon at its next update, which the browser decides.

`email-logo.png` is drawn the same way ([C2.7.7](../concepts/C2-backend.md#c277-messages-in-the-users-language)).

---

## H3.11 Commands at a glance

| What | Command |
|---|---|
| Backend and Vite | `make start` (or `make up`, then `make dev`) |
| Tests once, at every save, one file | `make fe-test`, `npm run test:watch`, `npx vitest run src/pages/X.test.tsx` |
| Types, style, fixes | `make typecheck`, `make lint`, `make fix` |
| A package | `npm install name` in `frontend/`; after a pull, `make fe-install` |
| A shadcn/ui component | `npx shadcn add name`, then `make fix` |
| Production build | `make fe-build` |
| The build with its service worker, http://localhost:4673 ([H3.8.4](#h384-the-app-with-no-network)) | `make fe-preview` |
| What the phone commands need, once ([H3.8.2](#h382-phone-screens)) | `make phone-setup` |
| A real phone; its screen on the computer; several sizes with no phone | `make phone`, `make phone-mirror`, `make responsive` |
| Example data | `make exercises-import`, then `make plans-demo` |
| Every check, backend included | `make check` |

---

← [H2. Backend: how to](H2-backend.md) · [Contents](../README.md) · [H4. Opening the database](H4-database-tools.md) →
