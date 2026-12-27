#!/usr/bin/env bash
# Puts back one backup of deploy/backup.sh: the database and the photos
# together, since rows without their files, or files without their rows, are
# a broken library. Run by `make prod-restore stamp=<date-time>`, which asks
# first.
set -euo pipefail

stamp=${1:?Usage: restore.sh <date-time of the backup, e.g. 20261224-033000>}
cd "$(dirname "$0")/.."
env=${PROD_ENV:-backend/.env}
compose=(docker compose -f compose.prod.yaml --env-file "$env")
db=backups/db-$stamp.dump
storage=backups/storage-$stamp.tar.gz
[ -f "$db" ] && [ -f "$storage" ] || { echo "No $db and $storage" >&2; exit 1; }

# Nobody writes while the two are replaced
"${compose[@]}" stop app queue
"${compose[@]}" up -d --wait postgres

"${compose[@]}" exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --single-transaction' < "$db"
"${compose[@]}" run --rm --no-deps -T --entrypoint sh app -c 'rm -rf /app/storage/app && tar -C /app/storage -xzf -' < "$storage"

"${compose[@]}" up -d
echo "Restored $stamp"
