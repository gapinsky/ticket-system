# Plan wdrożenia: system zgłoszeń IT (Ticket.io)

Stan na 01.12.2026. Podstawa: `System_ticketowy_opracowanie_KOPIA_przed_formatowaniem.pages` (rozdz. 1–28 z diagramami), załącznik GUI Wariant A, trzy instrukcje PDF, pliki SQL i repozytorium.

Nie uruchamiałem builda ani testów i nie zaglądałem do bazy w wolumenie Dockera.

## 1. Zakres obowiązkowy

Protokół (rozdz. 5) i diagram Gantta (rozdz. 7) wymagają **działającego prototypu trzech przypadków użycia**:

| Przypadek | Odpowiada | Potrzebne do jego pokazania |
|---|---|---|
| F01 Logowanie | AG | F02 wylogowanie, F03 role, konta startowe |
| F09 Tworzenie zgłoszenia | SP | F14 lista własnych, F15 szczegóły, zapis historii i powiadomienia |
| F11 Zmiana statusu | KŁ | F10 lista wszystkich, F15, zapis historii i powiadomienia |

Do tego AG: integracja prototypu oraz instrukcja wdrożenia i wycofania.

Etapy 1–9 dają ten zakres z wdrożeniem. Etap 10 to rozbudowa do pełnego F01–F20.

## 2. Co już jest (stan przed etapem 1)

| Element | Stan | Co z nim |
|---|---|---|
| Node 24.20, npm 12.2.2, Git 2.54 | zainstalowane | wystarczy |
| Docker 29.8.2, Compose v5.6.0 | zainstalowane, silnik działa | wystarczy |
| Next.js 16.4.2, React 19.3, TypeScript, Tailwind 4, shadcn/ui | w `frontend/` | zostaje |
| Ekran logowania | sam widok, bez logiki | do poprawy (etap 5) |
| Strony 401, 403, 404, błąd 500 | gotowe | zostają |
| Komponenty `alert`, `button`, `field`, `input`, `label`, `separator` | gotowe | zostają |
| `schema.prisma` | zgodny z diagramem z rozdz. 16 | do uzupełnienia (etap 3) |
| Migracja `20261019144841_init` | tworzy tylko starą tabelę `Role` | usunąć i wygenerować od nowa |
| `docker-compose.yml` | tylko PostgreSQL 16 | rozbudować (etap 9) |
| `backend/` (NestJS) | tylko „Hello World” | usunąć, patrz decyzja A |

## 3. Niezgodności kodu z opracowaniem

| # | W kodzie | W opracowaniu |
|---|---|---|
| 1 | Next.js i osobny NestJS | jeden projekt Next.js, Route Handlers (17.1, 17.2, 17.7) |
| 2 | logowanie adresem e-mail | login i hasło (1.2, 15.3, 20.1) |
| 3 | trzy role: Użytkownik, Agent, Administrator | dwie: Pracownik i Administrator |
| 4 | podgląd „kolejki” z algorytmem i etykietą „Wskazanie” | lista „Moje zgłoszenia” ze statusami Wysłane, W trakcie, Zamknięte |
| 5 | hasło „Inteligentny system zgłoszeniowy” i opis o agencie | „Zgłoszenia do działu IT w jednym miejscu” (makieta) |
| 6 | logowanie pod `/` | `/login` (Wariant A) |
| 7 | w `AuthHeroBanner` dwa razy to samo kółko | błąd kopiowania |

## 4. Decyzje do podjęcia przed startem

**A. Architektura.** Opracowanie jednoznacznie wymaga jednego projektu Next.js. Rekomendacja: przenieść `frontend/` do katalogu głównego, przenieść tam Prisma, usunąć `backend/`. Teraz kosztuje to mało, bo backend jest pusty.

**B. Model bazy.** W folderze „Baza danych” są trzy warianty z 30.11, a w opracowaniu czwarty (diagram), któremu odpowiada `schema.prisma`. Warianty `uproszczona` i `modulowa` mają inny model (wersjonowanie, tylko dopisywanie). Rekomendacja: **diagram z rozdz. 16** z poprawkami z etapu 3, a z `baza_danych.sql` przejąć ograniczenia i trigger historii. Jeśli zespół chce któryś wariant wersjonowany, trzeba najpierw zmienić rozdz. 16, a etap 3 będzie inny.

**C. Kategorie.** Diagram ma je jako enum, a rozdz. 22 wymaga zmiany słowników „bez ingerencji w kod” (stanowiska, działy, kategorie). Rekomendacja: **tabela `categories`** już w pierwszej migracji i poprawiony diagram. Makieta „Firma” obsługuje tylko stanowiska i działy, więc zarządzanie kategoriami trzeba tam dodać (etap 10) albo wykreślić kategorie z rozdz. 22.

## 5. Plan krok po kroku

### Etap 1. Jeden projekt Next.js — zrobione 01.12.2026

Punkty 1–3, 5 i 6 są wykonane. Z punktu 4 wpis `allowScripts` jest przeniesiony, a zmiany w głównym katalogu repozytorium nadal tam leżą: trzeba je odrzucić przed scaleniem gałęzi, inaczej Git je zablokuje. Po scaleniu zostaną tam też nieśledzone foldery `backend/` i `frontend/` (`node_modules`, `.env`, `generated`), które można usunąć po przeniesieniu potrzebnych wartości z `.env`.

1. Przenieść zawartość `frontend/` do katalogu głównego (`git mv`).
2. Przenieść `backend/prisma/`, `backend/prisma.config.ts` i `DATABASE_URL` z `backend/.env` do głównego `.env`.
3. Usunąć `backend/` oraz stary `package.json` z katalogu głównego (skrypt `concurrently`).
4. W głównym katalogu repozytorium (poza worktree) są niezacommitowane zmiany w `package.json` i `package-lock.json` (Prisma, `pg`, `dotenv`, `allowScripts`). Wpis `allowScripts` przenieść do nowego `package.json`, resztę odrzucić.
5. Dodać `.env.example` i scalić oba pliki `.gitignore`, tak żeby wyjątek `!.env.example` (jest już w głównym) nadal działał.
6. Rekomendacja: wyłączyć `cacheComponents` i `partialPrefetching` w `next.config.ts`. Prawie każdy widok zależy od sesji, więc te opcje tylko komplikują.

Układ katalogów odpowiada warstwom (17.2) i modułom (17.3):

```
app/                  widoki i app/api/**/route.ts
components/
server/modules/       auth, authorization, users, organization,
                      tickets, concurrency, history, notifications
server/db.ts          klient Prisma
lib/                  schematy Zod i typy wspólne
prisma/
tests/  e2e/
compose.yaml  Dockerfile  Caddyfile  .env.example
```

**Gotowe, gdy** (razem z etapem 2, bo `prisma.config.ts` wymaga zainstalowanej Prismy): `npm run build` i `npm run lint` przechodzą, a ekran logowania wygląda jak przed przeniesieniem.

### Etap 2. Instalacja zależności — zrobione 01.12.2026

Zainstalowane i sprawdzone: `prisma validate` i `generate`, hash Argon2id, `lint`, `build`, ekran logowania w przeglądarce (komputer i telefon). shadcn dołożył `sonner` i `next-themes`.

Next.js i `eslint-config-next` zaktualizowane z 16.4.2 do 16.4.6; `npm audit` nie zgłasza już ostrzeżeń dla `next`.

Zostało:

- `npx playwright install` (przeglądarki do testów) przed etapem 4;
- pozostałe ostrzeżenia `npm audit` dotyczą pakietów pośrednich, m.in. krytyczne dla `cross-spawn` (Windows). Nie uruchamiać `npm audit fix --force`, bo cofnąłby Prismę do 6.x;
- npm zablokował skrypty instalacyjne `esbuild`, `fsevents` i `unrs-resolver`; sprawdzone narzędzia działają bez nich.

Prisma trzeba przypiąć do 7.10.1: `npm view prisma version` pokazuje dziś `8.0.0-rc.36`, więc instalacja bez numeru wersji może wciągnąć wydanie kandydujące.

```bash
npm install @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg better-auth@1.7.29 @node-rs/argon2@2.2.2 zod@4.6.7 react-hook-form@7.92.0 @hookform/resolvers@7.0.10 @tanstack/react-query@5.108.4 server-only
```

```bash
npm install -D prisma@7.10.1 @types/pg @types/node@24 dotenv tsx vitest@5.1.2 @playwright/test@1.65.1
```

```bash
npx playwright install
```

```bash
npx shadcn@latest add select textarea radio-group table badge card tabs dialog alert-dialog sheet dropdown-menu sonner skeleton avatar
```

Npm 12 blokuje skrypty instalacyjne, dlatego Prisma potrzebuje wpisu `allowScripts` (etap 1, punkt 4).

**Zostaje z obecnych:** `next`, `react`, `react-dom`, `@base-ui/react`, `class-variance-authority`, `cn`, `lucide-react`, `shadcn` (importuje go `globals.css`), `tw-animate-css`, Tailwind, ESLint.

**Niepotrzebne:** wszystkie pakiety `@nestjs/*`, `rxjs`, `reflect-metadata`, `supertest`, `source-map-support`, `oxlint`, `concurrently`. Nie instalować Redisa, WebSocketów ani osobnego serwera API. `psql` lokalnie nie jest potrzebny (jest w kontenerze). Foldery `.agents`, `.windsurf` i `.claude/skills` w backendzie to pomoce dla asystentów AI, nie część systemu.

### Etap 3. Baza danych

Cała baza ma być wdrożona naraz. Aktualny projekt (do akceptacji): [docs/baza/PROJEKT_BAZY.md](docs/baza/PROJEKT_BAZY.md). Zastępuje on poniższą listę tam, gdzie się różnią.

1. Modele w `schema.prisma` według `docs/baza/schemat.sql` (12 tabel).
2. Dodatkowa migracja SQL: ograniczenia `CHECK`, wyzwalacze, indeksy częściowe i po `lower(name)`.
3. Seed (`prisma/seed.ts`): administrator `admin` z hasłem z `.env`, kategorie, przykładowe działy i stanowiska, w dev także pracownik testowy.
4. `ticketNumber` jest `BigInt`, którego `JSON.stringify` nie obsłuży: konwertować w odpowiedzi API.

Reset lokalnej bazy kasuje dane w wolumenie `ticket-system_postgres_data`, więc najpierw sprawdzić, czy nie ma tam nic potrzebnego. W Prisma 7 po migracji trzeba osobno wywołać generowanie klienta i seed.

**Gotowe, gdy:** `prisma migrate dev`, `prisma generate` i `prisma db seed` przechodzą na pustej bazie.

### Etap 4. Wspólny fundament (przed podziałem pracy)

- `server/db.ts`: jeden klient Prisma z adapterem `pg`.
- Jednolity format błędu i kody 200, 201, 204, 400, 401, 403, 404, 409, 500 (15.2); bez szczegółów wewnętrznych dla klienta.
- Walidacja Zod, te same schematy w formularzu i w API.
- `requireUser()` i `requireRole()` wywoływane w **każdym** Route Handlerze i chronionej stronie. Sprawdzenie w `proxy.ts` służy tylko do przekierowań.
- Ochrona CSRF własnych endpointów: sprawdzanie nagłówka `Origin` i cookie `SameSite=Lax`. BetterAuth chroni tylko swoje trasy.
- Układ paneli: menu boczne, pasek górny, dolna nawigacja na telefonie; TanStack Query i komunikaty toast.
- Konfiguracja Vitest (z osobną bazą testową) i Playwright.

### Etap 5. F01 Logowanie, F02, F03 (AG)

Konfiguracja BetterAuth:

| Wymaganie (15.3) | Realizacja |
|---|---|
| login i hasło | wtyczka `username` |
| brak rejestracji, konta zakłada admin | `disableSignUp`, `disabledPaths` i test |
| Argon2id | własne `hash` i `verify` z `@node-rs/argon2` |
| hasło: min. 8 znaków, wielka litera, cyfra, znak specjalny | schemat Zod (wymóg z makiety A.21) |
| 30 min bezczynności | `expiresIn` 30 min, krótki `updateAge`, bez `cookieCache` |
| maks. 12 h | **brak w bibliotece**: sprawdzać `createdAt` w `requireUser()` |
| jedna sesja na użytkownika | **brak w bibliotece**: hook usuwający starsze sesje przy tworzeniu nowej |
| unieważnianie sesji | aplikacja usuwa sesje po dezaktywacji, zmianie hasła i roli |
| role USER i ADMIN | pole `role` jako `additionalFields`, sprawdzane w `requireRole()` |

Szczegóły w punkcie 6 [projektu bazy](docs/baza/PROJEKT_BAZY.md). Konta zakłada administrator; aplikacja zapisuje je przez Prisma, bez wtyczki admin.

Widok: pole „Login”, treści i podgląd zgłoszeń jak na makiecie, dwie role, jeden komunikat dla złego hasła i nieaktywnego konta, przekierowanie według roli, „Wyloguj”.

**Gotowe, gdy:** testy potwierdzają logowanie obu ról, błąd dla złych danych i nieaktywnego konta, 403 dla pracownika w `/admin`, wygaśnięcie sesji i wyparcie starej sesji nową.

### Etap 6. F09 Tworzenie zgłoszenia, F14, F15 (SP)

- `POST /api/tickets`, `GET /api/tickets`, `GET /api/tickets/[id]`.
- W jednej transakcji: zgłoszenie (status Wysłane, autor z sesji), wpis historii, powiadomienie dla każdego aktywnego administratora.
- Widoki `/nowe-zgloszenie`, `/moje-zgloszenia` (zakładki Aktywne i Archiwum), `/zgloszenie/[id]` (historia, postęp realizacji, autor).
- Pracownik dostaje tylko własne zgłoszenia, cudze zwraca 403.

**Gotowe, gdy:** formularz pokazuje błędy jak na makiecie A.4, po wysłaniu pojawia się „Zgłoszenie wysłane”, a test potwierdza brak dostępu do cudzego zgłoszenia.

### Etap 7. F11 Zmiana statusu, F10 (KŁ)

- `GET /api/tickets` dla admina zwraca wszystkie; `PATCH /api/tickets/[id]/status`.
- Dozwolone tylko Wysłane → W trakcie → Zamknięte. Pozostałe opcje nieaktywne w widoku i odrzucane przez serwer.
- Aktualizacja warunkowa: oczekiwany status, brak usunięcia, brak aktywnej blokady edycji (15.4). Jeśli nie zmieniono żadnego wiersza: 409.
- Ta sama transakcja zapisuje `assignee`, `startedAt` lub `completedAt`, historię i powiadomienie dla autora.
- Widoki `/admin/zgloszenia` (liczniki, zakładki) i `/admin/zgloszenie/[id]` z potwierdzeniem zamknięcia (A.17, A.18).

Etapy 6 i 7 mogą iść równolegle po etapie 5, jeśli etap 4 jest zamknięty, a F11 korzysta ze zgłoszeń z seeda.

**Gotowe, gdy:** testy obejmują poprawne przejścia, niedozwolone przejście, równoczesną zmianę i aktywną blokadę.

### Etap 8. Integracja i testy (wszyscy)

- Playwright, pełna ścieżka: logowanie pracownika → nowe zgłoszenie → logowanie admina → W trakcie → Zamknięte → archiwum.
- Rozdz. 22: lista poniżej 2 s przy 1000 zgłoszeń (seed testowy), zgłoszenie w maks. 3 krokach i poniżej 2 min, Chrome, Firefox, Safari i Edge, układ od 360 px, obsługa klawiaturą.
- Wyniki wpisać do rozdz. 23 i 24, które są teraz puste.

### Etap 9. Wdrożenie on-premises (AG)

- `Dockerfile` wieloetapowy, `output: "standalone"`.
- `compose.yaml` z usługami `db`, `app`, `proxy` i jednorazową `migrate` (obraz standalone nie zawiera narzędzia Prisma).
- Port bazy niewystawiony na produkcji (w dev osobny `compose.override.yaml`, tylko `127.0.0.1`); hasła z `.env`, nie z pliku compose.
- Reverse proxy z HTTPS. Rekomendacja: Caddy; certyfikat wewnętrzny wymaga zainstalowania go na stanowiskach.
- Skrypt `pg_dump` i sprawdzone odtworzenie, healthchecki, logi (17.8).
- Ograniczenie do LAN i VPN ustawia się na zaporze, opisać w instrukcji.
- Uzupełnić rozdz. 13 instrukcji wdrożenia (polecenia, wersje, zmienne, porty).

**Gotowe, gdy:** na czystym klonie `docker compose up -d --build` i kontrole z rozdz. 9 instrukcji przechodzą, dane przetrwają restart.

### Etap 10. Rozbudowa do pełnego opracowania

| Kolejność | Zakres | Uwagi |
|---|---|---|
| 10.1 | F18 SSE (`/api/events`), dzwonek, odczytywanie | należy do zakresu z 1.2; zdarzenia tylko dla uprawnionych; połączenie **nie może przedłużać sesji** i kończy się po jej unieważnieniu; po wznowieniu odświeżyć dane (także zapytania w tle nie mogą liczyć się jako aktywność) |
| 10.2 | F04–F08 konta, ekran „Firma” (działy, stanowiska, ewentualnie kategorie) | `/admin/konta`, `/admin/konta/nowe`, `/admin/konta/[id]`, `/admin/firma` |
| 10.3 | F12, F13 i blokady | blokada 5 min, przedłużanie co 30 s, operacje atomowe; usunięcie logiczne (`deletedAt`) |
| 10.4 | F16, F17, F20 | szukanie po numerze, tytule i opisie; test poniżej 1 s przy 1000 zgłoszeń |
| 10.5 | Zadania okresowe | usuwanie powiadomień starszych niż 30 dni i wygasłych sesji |

## 6. Do poprawienia w opracowaniu

1. Rozdz. 23 i 24 są puste; instrukcje (25, 26) to na razie tabele załączników i dokumenty „projektowe”.
2. Tabela raportów wymienia `raport_01.txt`–`raport_05.txt`; nie znalazłem tych plików.
3. Sprawozdania w folderze „Sprawozdania” opisują starą koncepcję (algorytm, rola Agent, NestJS, F01–F28). Są sprzeczne z opracowaniem.
4. Diagram bazy: tabele logowania, telefon, numer biura, kategorie.
5. Brak funkcji F dla działów i stanowisk, choć są w GUI, modułach i makietach.
6. Wymagania dla hasła są tylko na makiecie, dopisać do 15.3.
7. Makieta A.18 mówi o statusie „Rozwiązane” zamiast „Zamknięte”; A.17 raz pisze „Zakończ”, A.18 „Zamknięte”.
8. W specyfikacji F13 jest uszkodzony tekst, kończy się na „zablokowana.a new)”.
9. Instrukcje mówią „Zaloguj”, makiety „Zaloguj się”.
