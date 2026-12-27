#!/bin/sh
# The production web container's start: Laravel's caches, then FrankenPHP.
# The caches are made here, not in the image: they hold the configuration,
# which comes from the server's backend/.env at run time. The migrations are
# not run here: `make prod-deploy` runs them once, not each container.
set -e

php artisan optimize
exec frankenphp run --config /etc/frankenphp/Caddyfile
