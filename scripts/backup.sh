#!/bin/sh
# Dump of the database from the running `db` service.
# Usage: scripts/backup.sh [directory]   (default: backups/ in the project)
set -eu

root=$(cd "$(dirname "$0")/.." && pwd)
dir=${1:-"$root/backups"}
# The dump holds personal data and password hashes: readable only by its owner.
umask 077
mkdir -p "$dir"
dir=$(cd "$dir" && pwd)
cd "$root"

file="$dir/ticket_system-$(date +%Y%m%d-%H%M%S).dump"
trap 'rm -f "$file.partial"' EXIT

docker compose exec -T db pg_dump -U ticket -d ticket_system --format=custom > "$file.partial"
# A dump that cannot be listed is not a backup.
docker compose exec -T db pg_restore --list < "$file.partial" > /dev/null
mv "$file.partial" "$file"
echo "$file"
