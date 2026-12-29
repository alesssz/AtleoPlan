# H6. Deployment

Putting the app on the free server and keeping it there: the files that make the production stack, how it serves a request, the first deploy step by step, updates, backups and restoring, trying it on the computer first, and what to check when something fails. Why this server and this shape: [D2.6](../design/D2-decisions.md#d26-hosting).

## Contents

- [H6.1 The pieces](#h61-the-pieces)
- [H6.2 How a request is served](#h62-how-a-request-is-served)
  - [H6.2.1 Security settings](#h621-security-settings)
- [H6.3 The first deploy](#h63-the-first-deploy)
  - [H6.3.1 The server](#h631-the-server)
  - [H6.3.2 The address](#h632-the-address)
  - [H6.3.3 The settings](#h633-the-settings)
  - [H6.3.4 Starting it](#h634-starting-it)
- [H6.4 Updating](#h64-updating)
- [H6.5 Backups](#h65-backups)
  - [H6.5.1 A copy on Google Drive](#h651-a-copy-on-google-drive)
  - [H6.5.2 Restoring](#h652-restoring)
- [H6.6 Trying it on the computer](#h66-trying-it-on-the-computer)
- [H6.7 Day to day](#h67-day-to-day)
- [H6.8 When it does not work](#h68-when-it-does-not-work)

---

## H6.1 The pieces

| File | What it is |
|---|---|
| `Dockerfile`, stage `prod` | One image for the web server and the worker: FrankenPHP with PHP's extensions, the backend with its packages (`--no-dev`, optimised autoloader, Filament's assets, the `storage` link) and the React app's build in `/srv/app`. Built in stages, so git, Composer and Node stay out of it; it runs as the user `atleoplan`, not root |
| `compose.prod.yaml` | Three services: `app` (FrankenPHP on 80 and 443, HTTP/3 on 443/udp), `queue` (`queue:work`), `postgres`. Four volumes: `storage` (photos, logs), `caddy-data` (the certificates), `caddy-config`, `postgres-data`. Its own project name, `atleoplan-prod`, so it can run beside the development stack |
| `docker/caddy/Caddyfile` | The site: HTTPS, compression, headers, Laravel's paths to PHP, the rest to the React app (H6.2) |
| `docker/php/prod.ini` | PHP's production settings over `php.ini-production`: upload limits as in development, OPcache that never rereads files (the code changes only with a new image), UTC |
| `docker/php/prod-start.sh` | The web container's start: `php artisan optimize` (config, routes, views, events cached), then FrankenPHP |
| `deploy/production.env.example` | The model of the server's `backend/.env`, with every setting production needs |
| `deploy/cloud-init.yaml` | The server's first start: ports, Docker, the clone, the nightly backup (H6.3.1) |
| `deploy/backup.sh`, `deploy/restore.sh` | The database and the photos, saved and put back together (H6.5) |
| `Makefile`, the `prod-*` targets | Every command on the server: `make help` lists them |

The settings live in one file, `backend/.env` on the server, never committed: Laravel reads it inside the containers (`env_file`), and Compose reads it for Postgres's password (`--env-file`). The `prod-*` targets pass both; `PROD_ENV` names another file (H6.6).

---

## H6.2 How a request is served

FrankenPHP is the front door itself, with no proxy before it: Caddy inside it gets and renews the certificate for `SERVER_NAME` from Let's Encrypt, and sends each request one of two ways.

| Paths | Served by | Content-Security-Policy |
|---|---|---|
| `/api/*`, `/sanctum/*`, `/auth/*`, `/admin`, `/livewire*`, `/filament/*`, `/up` | Laravel (`php_server`, root `/app/public`) | `frame-ancestors 'none'` (Filament and Livewire need inline scripts and styles) |
| `/css/filament/*`, `/js/filament/*`, `/fonts/filament/*` | files of `/app/public` | the same |
| `/storage/*` | files of the public disk, through the `storage` link | `default-src 'none'; sandbox`: an uploaded file never runs as a page |
| everything else | the React app's files in `/srv/app`; an unknown path gets `index.html`, and the React router takes it | the app's own: `'self'` only, the inline theme script of `index.html` by its hash |

**Caching:** `/assets/*`, whose names carry a hash, a year and `immutable`; every other file of the React app `no-cache` (revalidated each time), so `index.html`, `sw.js` and the manifest of a new deploy are seen at once.

**The inline script's hash.** The theme script in `frontend/index.html` is allowed by its SHA-256 in the Caddyfile; changed without the hash, it is blocked in production only, and a light-theme user sees a dark flash at every start. `scripts/caddy-csp.test.mjs`, part of `make check`, fails then and prints the new hash to paste.

**The service worker** answers navigations with the React app, except Laravel's pages (`navigateFallbackDenylist` in `vite.config.ts`): a path added to the Caddyfile's Laravel list goes there too.

### H6.2.1 Security settings

- **The client's address is the real one:** FrankenPHP receives the connection itself (Docker keeps the source address of published ports), so Laravel needs no `trustProxies()`; the sign-in rate limits count per person ([C2.7.4](../concepts/C2-backend.md#c274-slowing-down-password-guessing)). A proxy or CDN put in front later needs it.
- **Only the app's host:** `trustHosts()` in `bootstrap/app.php` accepts `APP_URL`'s host and its subdomains, outside local and tests; Caddy answers no other name anyway.
- **Headers:** HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` (not `no-referrer`: Sanctum knows a private photo's `<img>` by its `Referer`, [C2.5.9](../concepts/C2-backend.md#c259-the-photos-of-an-exercise)), no `Server` or `X-Powered-By`.
- **Request bodies** stop at 16 MB in Caddy (`request_body`), PHP's `post_max_size`: a little over the largest upload, a 10 MB photo ([C2.5.10](../concepts/C2-backend.md#c2510-rate-limits)).
- **In `.env`:** `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`, `LOG_LEVEL=info`. The code is public, so the secrets (`APP_KEY`, the database's password, Google's secret) exist only in that file ([P1.5](../project/P1-conventions.md#p15-a-public-repository)).
- **No email:** people sign in with Google only (`AUTH_PASSWORDS=false`: no sign-up, reset or link to choose a password, [C2.7.11](../concepts/C2-backend.md#c2711-google-only-passwords-off)), and `MAIL_MAILER=log` writes to the log what would be sent ([D2.6](../design/D2-decisions.md#d26-hosting)).

---

## H6.3 The first deploy

Once; about an hour, most of it waiting.

### H6.3.1 The server

1. **An Oracle Cloud account** at [cloud.oracle.com](https://cloud.oracle.com), Always Free: the home region (Milan or Frankfurt) cannot be changed later; the card is for verification only.
2. **Compute → Instances → Create instance:**
   - image **Ubuntu 24.04** (not Minimal), shape **VM.Standard.A1.Flex** (Ampere, ARM): 2 OCPU and 12 GB of RAM are plenty, and leave room in the free 4 and 24;
   - **Add SSH keys**: the computer's public key (`~/.ssh/id_ed25519.pub`; `ssh-keygen -t ed25519` makes one);
   - **Advanced options → Management → cloud-init script**: paste `deploy/cloud-init.yaml`;
   - "Out of capacity" means none free in that region right now: try another availability domain, or later.
3. **The network:** the instance's subnet → its **security list** → **Add ingress rules**, source `0.0.0.0/0`: TCP 80, TCP 443, UDP 443. Oracle's Ubuntu also blocks them in `iptables`; cloud-init opened those.
4. **Log in:** `ssh ubuntu@<public IP>`, then `cloud-init status --wait` until `done` (a few minutes), `exit` and log in again, so the `docker` group applies. `docker ps` answers without `sudo`, and `~/AtleoPlan` is the clone.

### H6.3.2 The address

At [duckdns.org](https://www.duckdns.org), signed in with Google: the subdomain `atleoplan` → the VM's public IP. The IP stays while the instance exists; a **reserved** public IP (free, in the instance's VNIC) survives deleting it too.

`getent hosts atleoplan.duckdns.org` on the server answers its IP before going on: Caddy asks Let's Encrypt for the certificate at its first start, and Let's Encrypt refuses a name after a few failures an hour.

### H6.3.3 The settings

```bash
cd ~/AtleoPlan
make prod-env        # backend/.env from the model, a new APP_KEY and database password
nano backend/.env
```

- **The address**, in five places: `APP_URL`, `FRONTEND_URL`, `ADMIN_URL` (`https://…`), `SANCTUM_STATEFUL_DOMAINS` and `SERVER_NAME` (the name alone). The model has `atleoplan.duckdns.org`.
- **Google's two lines**, the client of [S1.11.4](../start/S1-setup.md#s1114-the-client-and-its-secret), with the production return address added to it and the app published ([S1.11.6](../start/S1-setup.md#s1116-later-when-deploying)).

`APP_KEY` never changes once people have signed in: it signs their sessions and encrypts their data.

### H6.3.4 Starting it

```bash
make prod-deploy     # the image built on the server (5–10 minutes the first time), migrations, start
make prod-library    # muscles, equipment, the exercise library with its photos, translated
```

Then `https://atleoplan.duckdns.org`: sign in with Google, and make that account admin with `make prod-admin email=<its address>`. The panel, `/admin`, shares the session with the app: no password of its own.

**Checked once, on the phones** ([H3.8.5](H3-frontend.md#h385-installing-the-app)): on an iPhone, the Share menu's steps from Home's banner, the icon, the black status bar; on Android, the install.

---

## H6.4 Updating

After a merge on `main`, on the server:

```bash
cd ~/AtleoPlan && git pull --ff-only && make prod-deploy
```

`prod-deploy` builds the new image, runs the migrations in a container of their own before the new code serves, recreates `app` and `queue` (the worker keeps the old code in memory until then), and deletes the replaced image. A change to `deploy/cloud-init.yaml` applies to a new server only; on this one, by hand.

---

## H6.5 Backups

`make prod-backup` writes two files to `~/AtleoPlan/backups/`, with the same date and time:

- `db-<date>.dump`: the database, `pg_dump`'s own format;
- `storage-<date>.tar.gz`: `storage/app`, both photo disks, the library's and the users' own ([D2.5](../design/D2-decisions.md#d25-photos)), which go together with the rows.

Cron runs it every night at 03:30 (`/etc/cron.d/atleoplan-backup`, from cloud-init), with its output in `~/backup.log`. Only the newest 5 backups are kept, the oldest deleted by each new one: the space they take never grows, and the most recent is at most a day old. `BACKUP_KEEP=<n>` in the cron line keeps another number; the schedule (`30 3 * * *`) sets how far back the copies go, not the space.

### H6.5.1 A copy on Google Drive

A copy on the same disk does not survive the server. With `BACKUP_REMOTE` set, each backup is copied by rclone (installed by cloud-init) to Google Drive, which keeps the newest 5 too. They are counted from the Drive's own list, not mirrored from the server's folder, so a new server's first backup leaves the older copies there.

1. **The remote**, on the server: `rclone config` → `n`, name `gdrive`, storage `drive`, client id and secret empty, scope `drive.file` (rclone sees only what it wrote), then **No** to the browser question: it prints an `rclone authorize "drive" …` command to run on a computer with a browser and rclone (`brew install rclone`); the token it prints goes back into the server's prompt. The copies go to the Drive of the Google account signed in at that step, whatever account the app's sign-in uses.
2. **The cron line** gets the variable: `sudo nano /etc/cron.d/atleoplan-backup`, `BACKUP_REMOTE=gdrive:AtleoPlan` before `make prod-backup`.
3. **Checked:** `BACKUP_REMOTE=gdrive:AtleoPlan make prod-backup`, then `rclone ls gdrive:AtleoPlan`.

Five backups take a small part of the 15 GB of a Google account.

### H6.5.2 Restoring

```bash
make prod-restore stamp=20261224-033000
```

It asks first, stops `app` and `queue`, replaces the database (`pg_restore --clean`, in one transaction) and `storage/app` together, and starts them again. From Google Drive: `rclone copy gdrive:AtleoPlan backups/ --include "*-<date>.*"` first. On a new server: H6.3 up to `make prod-deploy` with the old `backend/.env` (its `APP_KEY` above all), then the restore instead of `make prod-library`.

---

## H6.6 Trying it on the computer

The production stack runs beside the development one, on other ports, from a settings file outside the repository:

```bash
make prod-env PROD_ENV=$HOME/atleoplan-prod.env
```

In that file: `https://localhost:9443` for the three URLs, `SANCTUM_STATEFUL_DOMAINS=localhost:9443`, `SERVER_NAME=localhost`, and two lines more, `HTTP_PORT=9080` and `HTTPS_PORT=9443`. Then `make prod-deploy PROD_ENV=$HOME/atleoplan-prod.env`, and every other `prod-*` target with the same `PROD_ENV`.

At `https://localhost:9443`, the certificate is Caddy's own authority's, which the browser does not know: accept the warning. Google's sign-in needs `https://localhost:9443/auth/google/callback` in the client. Without it, `AUTH_PASSWORDS=true` in that file brings the password form back, and an account made in tinker (as in [H3.8.3](H3-frontend.md#h383-the-readmes-screenshots), step 1) signs in with it. `make prod-down PROD_ENV=…` stops it; `docker volume ls | grep atleoplan-prod` lists its data.

---

## H6.7 Day to day

| To | On the server |
|---|---|
| See what runs | `docker compose -f compose.prod.yaml ps` |
| Follow the web server, or the worker | `make prod-logs`, `make prod-logs s=queue` |
| Read Laravel's log, a file a day | `docker compose -f compose.prod.yaml exec app tail -f storage/logs/laravel-$(date +%F).log` |
| Any artisan command | `make prod-artisan c="queue:failed"` |
| Stop everything, data kept | `make prod-down`; `make prod-deploy` starts it again |
| See the disk | `df -h /`, `docker system df` |

The containers restart by themselves after a crash or a reboot (`restart: unless-stopped`). Ubuntu installs its security updates by itself (`unattended-upgrades`); a reboot it asks for (`/var/run/reboot-required`) is `sudo reboot`, a minute offline.

---

## H6.8 When it does not work

| What happens | Why |
|---|---|
| Oracle refuses to create the VM: "Incorrectly formatted request" | A character outside ASCII in the cloud-init script: the console encodes it in the browser and fails. Also while the account is still being set up, before the "fully provisioned" email |
| The site does not answer, or the browser warns about the certificate | Caddy could not get one: the name does not point at the VM yet (H6.3.2), or 80 and 443 are closed in the security list or in `iptables` (`sudo iptables -L INPUT --line-numbers`: the ACCEPT lines before the REJECT). `make prod-logs` shows Let's Encrypt's answer |
| `419` on every form, or signed out at once | `SANCTUM_STATEFUL_DOMAINS` is not the address the browser uses, or `APP_URL` is `http://` |
| `400 Bad request.` on every Laravel path | `APP_URL`'s host is not `SERVER_NAME` (`trustHosts()`) |
| `redirect_uri_mismatch` from Google | The client lacks `https://<domain>/auth/google/callback`, or `FRONTEND_URL` differs from it ([S1.11.7](../start/S1-setup.md#s1117-when-it-does-not-work)) |
| A photo's copies never appear | The worker is down: `make prod-logs s=queue`, then `make prod-artisan c="queue:failed"` |
| A change to `.env` is ignored | The config is cached at start: `docker compose -f compose.prod.yaml up -d --force-recreate app queue` |
| The theme flashes dark, the console reports a blocked inline script | `index.html`'s script changed and the Caddyfile has the old hash: `make scripts-test` prints the new one (H6.2) |
| The VM was stopped by Oracle | An Always Free VM idle for a week can be reclaimed ([D2.6](../design/D2-decisions.md#d26-hosting)); upgrading the account to Pay As You Go avoids it and stays free within the limits |
