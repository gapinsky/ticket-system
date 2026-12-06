#!/bin/sh
# Entry point of the `migrate` service: checks the settings, applies migrations, seeds an empty database.
set -eu

fail() {
  echo "Konfiguracja (.env): $1" >&2
  exit 1
}

# The password is put into a connection address, so no characters with a meaning there.
case "$POSTGRES_PASSWORD" in
  "" | *[!A-Za-z0-9._~-]*) fail "POSTGRES_PASSWORD może zawierać tylko litery, cyfry i . _ ~ - (np. openssl rand -hex 32)" ;;
esac
[ "${#BETTER_AUTH_SECRET}" -ge 32 ] || fail "BETTER_AUTH_SECRET musi mieć co najmniej 32 znaki (openssl rand -base64 32)"
case "$APP_HOST" in
  *[/:]*) fail "APP_HOST to sama nazwa lub adres IPv4 serwera, bez https:// i portu" ;;
esac

npx --no-install prisma migrate deploy
npx --no-install prisma db seed
