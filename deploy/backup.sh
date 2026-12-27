#!/usr/bin/env bash
# The production database and photos, into backups/ on the server, a week
# kept. With BACKUP_REMOTE set (an rclone remote and folder, e.g.
# gdrive:AtleoPlan) a copy goes there too, a week kept: a copy on the same
# disk does not survive the server. Run by `make prod-backup`, every night by
# cron.
set -euo pipefail

cd "$(dirname "$0")/.."
env=${PROD_ENV:-backend/.env}
compose=(docker compose -f compose.prod.yaml --env-file "$env")
dir=backups
stamp=$(date +%Y%m%d-%H%M%S)
mkdir -p "$dir"

# Written under a temporary name and renamed when complete: a dump cut short
# never looks like a backup
"${compose[@]}" exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "$dir/.db-$stamp.dump"
mv "$dir/.db-$stamp.dump" "$dir/db-$stamp.dump"

# storage/app holds both disks: the library's photos and the users' own.
# Livewire's temporary uploads are left out
"${compose[@]}" exec -T app tar -C /app/storage -czf - --exclude=app/private/livewire-tmp app > "$dir/.storage-$stamp.tar.gz"
mv "$dir/.storage-$stamp.tar.gz" "$dir/storage-$stamp.tar.gz"

find "$dir" -maxdepth 1 \( -name 'db-*.dump' -o -name 'storage-*.tar.gz' \) -mtime +7 -delete

if [ -n "${BACKUP_REMOTE:-}" ]; then
    rclone copy "$dir" "$BACKUP_REMOTE" --include "*-$stamp.*"
    rclone delete "$BACKUP_REMOTE" --min-age 8d
fi

ls -lh "$dir/db-$stamp.dump" "$dir/storage-$stamp.tar.gz"
