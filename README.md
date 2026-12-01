# Ticket.io

System zarządzania zgłoszeniami w dziale IT. Jeden projekt Next.js (modularny monolit), PostgreSQL i Prisma.

Kolejność prac opisuje [PLAN_WDROZENIA.md](PLAN_WDROZENIA.md).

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
npm run dev
```

Aplikacja działa pod adresem http://localhost:3000.
