# Ticket.io

System zarządzania zgłoszeniami w dziale IT. Jeden projekt Next.js (modularny monolit), PostgreSQL i Prisma.


## Uruchomienie lokalne

Wymagane: Node.js 24, npm, Docker z Docker Compose.

```bash
npm install
```

```bash
cp .env.example .env
```

```bash
npm run db:up
```

```bash
npx prisma migrate deploy
```

```bash
npx prisma generate
```

```bash
npx prisma db seed
```

```bash
npm run dev
```

Przed `migrate` ustaw w `.env` hasło pierwszego administratora i `BETTER_AUTH_SECRET`. Aplikacja działa pod adresem http://localhost:3000.

## Wdrożenie (Docker Compose)

Wymagane: Docker z Docker Compose. W `.env` ustaw `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, dane administratora (`ADMIN_*`) i `APP_HOST` (nazwa lub adres serwera).

```bash
docker compose up -d --build
```

Aplikacja działa pod adresem `https://APP_HOST`. Certyfikat wystawia wewnętrzny urząd Caddy; jego certyfikat główny trzeba zainstalować na stanowiskach:

```bash
docker compose cp proxy:/data/caddy/pki/authorities/local/root.crt ./caddy-root.crt
```

Kopia bazy (do `backups/`) i sprawdzenie, że da się ją odtworzyć:

```bash
scripts/backup.sh
```

```bash
scripts/restore.sh --check backups/NAZWA_PLIKU.dump
```

Odtworzenie danych: `scripts/restore.sh backups/NAZWA_PLIKU.dump`. Nie używaj `docker compose down -v`, bo usuwa dane.
