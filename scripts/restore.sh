#!/bin/sh
# Restores a dump made by scripts/backup.sh.
#   scripts/restore.sh --check <file>   restore into a temporary database, show row counts, remove it
#   scripts/restore.sh <file>           replace the data; the previous database stays as ticket_system_previous
#   add --yes to skip the question
set -eu

usage() {
  echo "Użycie: scripts/restore.sh [--check] [--yes] <plik.dump>" >&2
  exit 2
}

check=false
yes=false
file=
for arg in "$@"; do
  case "$arg" in
    --check) check=true ;;
    --yes) yes=true ;;
    -*) usage ;;
    *) [ -z "$file" ] || usage; file=$arg ;;
  esac
done
[ -n "$file" ] || usage
[ -r "$file" ] || { echo "Nie można odczytać pliku: $file" >&2; exit 1; }
file=$(cd "$(dirname "$file")" && pwd)/$(basename "$file")
cd "$(dirname "$0")/.."

sql() {
  database=$1
  shift
  docker compose exec -T db psql -U ticket -d "$database" -v ON_ERROR_STOP=1 -q "$@"
}

counts() {
  sql "$1" -c "SELECT 'users' AS tabela, count(*) FROM users
    UNION ALL SELECT 'tickets', count(*) FROM tickets
    UNION ALL SELECT 'ticket_history', count(*) FROM ticket_history
    UNION ALL SELECT 'notifications', count(*) FROM notifications"
}

# Restores into a new database first, so a damaged file leaves the current data untouched.
load() {
  sql postgres -c "DROP DATABASE IF EXISTS ticket_system_restore WITH (FORCE)" -c "CREATE DATABASE ticket_system_restore"
  docker compose exec -T db pg_restore -U ticket -d ticket_system_restore --exit-on-error --single-transaction < "$file"
}

drop_temporary() {
  sql postgres -c "DROP DATABASE IF EXISTS ticket_system_restore WITH (FORCE)"
}

if $check; then
  trap drop_temporary EXIT
  load
  counts ticket_system_restore
  echo "Kopię da się odtworzyć: $file"
  exit 0
fi

if ! $yes; then
  printf 'Dane w bazie zostaną zastąpione zawartością %s. Wpisz "tak": ' "$file"
  read -r answer
  [ "$answer" = "tak" ] || { echo "Przerwano."; exit 1; }
fi

# Whatever happens from here, try to bring the application back.
finish() {
  drop_temporary || true
  docker compose up -d
}
docker compose stop proxy app
trap finish EXIT

load
sql postgres \
  -c "DROP DATABASE IF EXISTS ticket_system_previous WITH (FORCE)" \
  -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'ticket_system'" \
  -c "ALTER DATABASE ticket_system RENAME TO ticket_system_previous" \
  -c "ALTER DATABASE ticket_system_restore RENAME TO ticket_system" > /dev/null
counts ticket_system
echo "Odtworzono: $file. Poprzednie dane są w bazie ticket_system_previous."
