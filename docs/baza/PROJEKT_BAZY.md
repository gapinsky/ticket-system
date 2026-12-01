# Projekt bazy danych

Status: **projekt do akceptacji, nic nie jest wdrożone.** Modele w `prisma/schema.prisma` i lokalna baza są bez zmian.

| Plik | Do czego służy |
|---|---|
| [ticket-system.drawdb.json](ticket-system.drawdb.json) | diagram do drawDB |
| [schemat.sql](schemat.sql) | pełna definicja z regułami, których diagram nie pokazuje; to ona jest wiążąca |

**Otwarcie w drawDB:** [drawdb.app/editor](https://www.drawdb.app/editor) → PostgreSQL → JSON → Create → wskazać `ticket-system.drawdb.json`. W istniejącym diagramie: File → Import. Nie używać eksportu SQL z drawDB jako migracji.

## 1. Tabele

| Moduł (rozdz. 17.3) | Tabele |
|---|---|
| Organization Management | `departments`, `positions` |
| Authentication, User Management | `users`, `sessions`, `accounts`, `verifications` |
| Ticket Management | `categories`, `tickets` |
| Concurrency Control | `ticket_locks` |
| Ticket History | `ticket_history`, `ticket_history_changes` |
| Notifications | `notifications` |

Moduł Authorization nie ma tabeli: role są dwie i stałe (`users.role`).

## 2. Przyjęte zasady

- **Atomowość i 3NF:** jedna wartość w kolumnie, bez JSON i list. Zmiany w historii to osobne wiersze. Rola jest enumem, więc konto ma dokładnie jedną.
- **Świadome wyjątki:** `tickets` trzyma stan bieżący obok historii, bo tak każe rozdz. 15.6. `users.name` powtarza imię i nazwisko, bo wymaga go BetterAuth (`CHECK` pilnuje zgodności). `email_verified`, `image`, pola OAuth w `accounts` i tabela `verifications` istnieją tylko dlatego, że wymaga ich biblioteka.
- **Klucze:** `uuidv7()` (rosną z czasem, lepsze dla indeksów niż losowe). Token blokady jest losowy (v4). `notifications` i `ticket_history_changes` mają klucze złożone.
- **Typy:** `text` z `CHECK` zamiast `varchar(n)`, wyłącznie `timestamptz`, numer zgłoszenia jako `IDENTITY`.
- **Integralność:** każdy klucz obcy ma jawne `ON DELETE`; klucze obce używane w zapytaniach są zindeksowane.

## 3. Wymagania a mechanizmy

| Wymaganie | W bazie | W aplikacji |
|---|---|---|
| jedna sesja na użytkownika | `UNIQUE (user_id)` | usunięcie starej sesji przed nową |
| 30 min bezczynności, maks. 12 h | `expires_at`, `created_at` | 30 min ustawia biblioteka, limit 12 h sprawdza aplikacja |
| hasła tylko jako skrót | `CHECK` na format Argon2id | haszowanie, reguły hasła |
| brak samodzielnej rejestracji (rozdz. 1.2) | nie dotyczy | `disableSignUp`, wyłączone trasy; konta zakłada administrator |
| konta dezaktywowane, nie usuwane (F06) | `is_active`, zakaz `DELETE` | blokada logowania, usunięcie sesji |
| zawsze jest ktoś, kto zakłada konta | zakaz wyłączenia ostatniego aktywnego administratora | seed pierwszego konta |
| statusy i edycja tylko przy „Wysłane” (F11–F13) | `CHECK` i wyzwalacz | uprawnienia, komunikaty |
| blokada edycji (15.4) | `ticket_locks` i dwa wyzwalacze | przedłużanie co 30 s |
| historia bez edycji (F19) | zakaz `UPDATE`, `DELETE`, `TRUNCATE` | zapis w tej samej transakcji |
| archiwum (F20) | `status = 'CLOSED'` | osobna zakładka |
| powiadomienia 30 dni | data z wpisu historii | zadanie okresowe |
| usunięcie działu czyści pole w koncie (makieta A.25) | `ON DELETE SET NULL` | potwierdzenie |
| słowniki edytowalne (rozdz. 22) | tabele, nie enumy | ekran „Firma” |

Baza nie wymusza, że każda zmiana zgłoszenia ma wpis w historii. Zapewnia to transakcja w aplikacji.

## 4. Różnice wobec diagramu z rozdz. 16

Po akceptacji trzeba podmienić diagram w opracowaniu.

| Diagram w opracowaniu | Projekt | Powód |
|---|---|---|
| `users.password_hash` | `accounts.password` | BetterAuth |
| `users.email` nieobowiązkowy | obowiązkowy i unikalny | BetterAuth |
| `users.last_login_at` | brak | decyzja zespołu |
| brak | `users.name`, `email_verified`, `image` | BetterAuth |
| brak | `users.phone`, `users.office_number` | makiety A.17, A.21 |
| `sessions.token_hash`, `last_activity_at` | `token`, `expires_at`, `updated_at`, `ip_address`, `user_agent` | BetterAuth; **token jest zapisany jawnie** |
| brak | `accounts`, `verifications` | BetterAuth (rozdz. 17.5 to dopuszcza) |
| enum `ticket_category` | tabela `categories` | rozdz. 22 |
| kolumny blokady w `tickets` | tabela `ticket_locks` | brak grup pustych kolumn, przedłużanie nie rusza zgłoszenia |
| `ticket_history.changes jsonb` | tabela `ticket_history_changes` | atomowość |
| `notifications.ticket_id`, `event_type`, `created_at` | `history_id` | te dane są już w historii |
| status i zdarzenie „completed” | `CLOSED` | „Zamknięte” |

## 5. Założenia do potwierdzenia

1. Status zmienia się tylko Wysłane → W trakcie → Zamknięte, bez zamykania z pominięciem etapu i bez wznawiania.
2. Realizację rozpoczyna aktywny administrator i to on zostaje przypisany; zamknąć może dowolny.
3. E-mail jest obowiązkowy (pole jest na makietach konta, choć F04 go nie wymienia). Nie wysyłamy na niego wiadomości i go nie weryfikujemy.
4. Login: 3–30 znaków, małe litery, cyfry, kropka i podkreślnik.
5. Tytuł do 255 znaków, opis bez limitu.
6. Używanej kategorii nie można usunąć, można ją wyłączyć. Makieta „Firma” nie ma jeszcze sekcji kategorii.
7. Numery zgłoszeń rosną od 1000, ale mogą mieć przerwy po nieudanych zapisach.
8. Pierwsze konto: seed tworzy administratora `admin`, a hasło i e-mail bierze z `.env`. Hasła nie ma w kodzie ani w repozytorium.

## 6. Konta i logowanie (BetterAuth)

Biblioteka działa w standardowym trybie, ze sprawdzaniem schematu.

- **Bez rejestracji:** `emailAndPassword.disableSignUp: true` oraz `disabledPaths` dla `/sign-up/email`, `/sign-in/email` (logujemy tylko loginem), `/update-user` i `/is-username-available`.
- **Konta zakłada administrator** w panelu (i seed): aplikacja zapisuje `users` i `accounts` w jednej transakcji Prisma, a hasło haszuje tą samą funkcją Argon2id. Endpoint sprawdza rolę `ADMIN` po stronie serwera.
- **Bez wtyczki admin**, więc nie ma pól `banned`; `firstName`, `lastName`, `role`, `isActive` to `additionalFields` z `input: false`.
- **Hook przy tworzeniu sesji** odrzuca nieaktywne konto i usuwa poprzednią sesję. Odrzucenie kończy się domyślnie błędem 500, więc aplikacja musi pokazać zwykły komunikat logowania.
- Zmiana hasła, roli lub dezaktywacja usuwa sesje użytkownika.

## 7. Przy wdrożeniu

- **PostgreSQL 18** zamiast 16. Wersja 19 wyszła 19.11.2026, więc 18 jest bezpieczniejszym wyborem. Od 18 wolumen Dockera montuje się w `/var/lib/postgresql`, a obecny wolumen z wersji 16 trzeba zastąpić nowym.
- Prisma: modele z `@map` na nazwy `snake_case`; `CHECK`, wyzwalacze, indeksy częściowe i po `lower(name)` dopisać w migracji SQL.
- BetterAuth: ID generowane przez bazę (`generateId: false`), `username({ displayUsername: false })`, pozostałe ustawienia z punktu 6.
- Dane startowe (kategorie, działy, stanowiska, konto `admin`) trafiają do seeda.

## 8. Co sprawdzono

- `schemat.sql` załadowany na jednorazowym PostgreSQL 16 z zastępczą funkcją `uuidv7()` (tylko na potrzeby testu). **Nie testowano na PostgreSQL 18.**
- 23 poprawne operacje przeszły, 34 niedozwolone zostały odrzucone; trzy testy równoczesności też (dwa blokady, jeden dwóch administratorów).
- BetterAuth 1.7.29 z adapterem Prisma na tych tabelach, 14 scenariuszy, m.in. logowanie konta założonego przez transakcję Prisma, wyparcie starej sesji, przedłużanie, wygaśnięcie, wylogowanie, nieaktywne konto oraz zablokowana rejestracja przez HTTP i z kodu serwera. Nie testowano limitu 12 h ani sprawdzania roli administratora, bo to kod aplikacji.
- Plik drawDB powstał z tej samej bazy (12 tabel, 14 relacji, 5 enumów) i przeszedł sprawdzenie wymaganych pól. **Import w drawDB nie został wykonany** przeze mnie.
