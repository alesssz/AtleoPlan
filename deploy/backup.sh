#!/usr/bin/env bash
# The production database and photos, into backups/ on the server. With
# BACKUP_REMOTE set (an rclone remote and folder, e.g. gdrive:AtleoPlan) a copy
# goes there too: a copy on the same disk does not survive the server. Both
# places keep the newest BACKUP_KEEP backups, 5 by default, so the space they
# take never grows. Run by `make prod-backup`, every night by cron.
set -euo pipefail

cd "$(dirname "$0")/.."
env=${PROD_ENV:-backend/.env}
compose=(docker compose -f compose.prod.yaml --env-file "$env")
dir=backups
stamp=$(date +%Y%m%d-%H%M%S)
keep=${BACKUP_KEEP:-5}
mkdir -p "$dir"

# From a list of file names, the date and time of the backups past the newest
# $keep: the names sort as their dates do
past_keep() {
    sed -n 's/^db-\(.*\)\.dump$/\1/p' | sort -r | tail -n +$((keep + 1))
}

# Written under a temporary name and renamed when complete: a dump cut short
# never looks like a backup
"${compose[@]}" exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "$dir/.db-$stamp.dump"
mv "$dir/.db-$stamp.dump" "$dir/db-$stamp.dump"

# storage/app holds both disks: the library's photos and the users' own.
# Livewire's temporary uploads are left out
"${compose[@]}" exec -T app tar -C /app/storage -czf - --exclude=app/private/livewire-tmp app > "$dir/.storage-$stamp.tar.gz"
mv "$dir/.storage-$stamp.tar.gz" "$dir/storage-$stamp.tar.gz"

for old in $(ls -1 "$dir" | past_keep); do
    rm -f "$dir/db-$old.dump" "$dir/storage-$old.tar.gz"
done

# The remote is pruned by its own list, not made a mirror of backups/: on a new
# server, whose folder is empty, a mirror would delete the older copies
if [ -n "${BACKUP_REMOTE:-}" ]; then
    rclone copy "$dir" "$BACKUP_REMOTE" --include "*-$stamp.*"
    for old in $(rclone lsf "$BACKUP_REMOTE" --include 'db-*.dump' | past_keep); do
        rclone delete "$BACKUP_REMOTE" --include "*-$old.*"
    done
fi

ls -lh "$dir/db-$stamp.dump" "$dir/storage-$stamp.tar.gz"
