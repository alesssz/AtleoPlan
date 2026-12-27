# syntax=docker/dockerfile:1

# The Laravel backend's image: the API, the admin panel and the queue worker.
# FrankenPHP serves HTTP and runs PHP in one container.
# - `dev`: what compose.yaml uses; the code is mounted from ./backend, not copied.
# - `prod`: what compose.prod.yaml uses; the code, its packages and the React
#   app's build inside, served over HTTPS by FrankenPHP's Caddy.

ARG FRANKENPHP_VERSION=1
ARG PHP_VERSION=8.4

# --- Runtime -----------------------------------------------------------------------
# What both images run on: PHP and its extensions, no build tools.
FROM dunglas/frankenphp:${FRANKENPHP_VERSION}-php${PHP_VERSION}-bookworm AS runtime

# - intl       per-language number and date formats; Filament requires it
# - gd, exif   photo conversions and camera orientation (medialibrary)
# - pcntl      lets queue workers finish the current job before stopping
RUN install-php-extensions pdo_pgsql intl zip gd exif pcntl opcache

WORKDIR /app

# --- Base --------------------------------------------------------------------------
# The runtime with Composer: development, and the step that installs packages
# for production.
FROM runtime AS base

# - git, unzip  for Composer
RUN apt-get update \
 && apt-get install -y --no-install-recommends git unzip \
 && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# A fixed place, so compose.yaml can keep the download cache in a volume
ENV COMPOSER_CACHE_DIR=/composer-cache

# --- Development -----------------------------------------------------------------
FROM base AS dev

RUN cp "$PHP_INI_DIR/php.ini-development" "$PHP_INI_DIR/php.ini"
COPY docker/php/dev.ini "$PHP_INI_DIR/conf.d/zz-atleoplan.ini"

# vendor/ lives in a volume, not in the folder shared with the computer: reading
# it through that folder costs over a second per request after a pause.
# sync-vendor copies it to the computer for the editor; rsync is only needed
# here, not in `base`.
RUN apt-get update \
 && apt-get install -y --no-install-recommends rsync \
 && rm -rf /var/lib/apt/lists/*

# Executable whatever the file's mode on the computer (Windows has none). A
# change to the script needs `make build`.
COPY --chmod=755 docker/php/sync-vendor.sh /usr/local/bin/sync-vendor

# Plain HTTP: with a host name Caddy would create HTTPS certificates
ENV SERVER_NAME=:8000
EXPOSE 8000

# No CMD: the default classic mode re-reads PHP files on every request, so
# code changes apply at once.

# --- Production: the backend's code and packages ---------------------------------
FROM base AS backend-build

# The packages first, so a change to the code alone reuses this layer
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-interaction --prefer-dist --no-scripts --no-autoloader

COPY backend/ ./
# storage/ stays out of the build context (.dockerignore): its folders, empty.
# Then what composer.json's post-autoload-dump does, without the step for the
# editor: the package list, then Filament's assets into public/, which Git
# does not keep. The link makes /storage serve the public disk.
RUN mkdir -p storage/app/public storage/app/private storage/framework/cache/data \
    storage/framework/sessions storage/framework/views storage/logs \
 && composer dump-autoload --no-dev --optimize \
 && php artisan package:discover --ansi \
 && php artisan filament:assets \
 && php artisan storage:link

# --- Production: the React app ---------------------------------------------------
FROM node:24-bookworm-slim AS frontend-build

WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# --- Production --------------------------------------------------------------------
FROM runtime AS prod

RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/php/prod.ini "$PHP_INI_DIR/conf.d/zz-atleoplan.ini"

COPY --from=backend-build /app /app
COPY --from=frontend-build /frontend/dist /srv/app
COPY docker/caddy/Caddyfile /etc/frankenphp/Caddyfile
COPY --chmod=755 docker/php/prod-start.sh /usr/local/bin/prod-start

# Not root: FrankenPHP may still listen on 80 and 443 (the capability), and
# owns what it writes: Caddy's certificates and Laravel's storage and caches.
# /data and /config whole: they are the image's XDG folders, where tinker
# writes too. Volumes take this ownership from the image when first created.
RUN useradd --create-home --uid 1000 atleoplan \
 && setcap CAP_NET_BIND_SERVICE=+eip /usr/local/bin/frankenphp \
 && chown -R atleoplan:atleoplan /data /config /app/storage /app/bootstrap/cache
USER atleoplan

CMD ["prod-start"]
