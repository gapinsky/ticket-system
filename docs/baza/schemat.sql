-- Ticket.io: projekt bazy danych (PostgreSQL 18+, ze względu na uuidv7()).
-- To jest PROJEKT. Nie jest jeszcze migracją i nie został wdrożony.
-- Opis decyzji: PROJEKT_BAZY.md. Diagram: ticket-system.drawdb.json.

BEGIN;

-- ─────────────────────────── typy wyliczeniowe ───────────────────────────
-- Tylko zbiory, które wynikają z reguł systemu. Słowniki edytowane
-- przez administratora (działy, stanowiska, kategorie) są tabelami.
CREATE TYPE user_role         AS ENUM ('USER', 'ADMIN');
CREATE TYPE ticket_status     AS ENUM ('NEW', 'IN_PROGRESS', 'CLOSED');
CREATE TYPE ticket_priority   AS ENUM ('LOW', 'NORMAL', 'HIGH', 'CRITICAL');
CREATE TYPE ticket_event_type AS ENUM ('CREATED', 'EDITED', 'STARTED', 'CLOSED', 'DELETED');
CREATE TYPE ticket_field      AS ENUM ('TITLE', 'DESCRIPTION', 'CATEGORY', 'PRIORITY', 'STATUS');

-- ─────────────────────────── organizacja ───────────────────────────
CREATE TABLE departments (
  id         uuid        NOT NULL DEFAULT uuidv7(),
  name       text        NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT departments_pkey PRIMARY KEY (id),
  CONSTRAINT departments_name_valid CHECK (name = btrim(name) AND char_length(name) BETWEEN 1 AND 150)
);
CREATE UNIQUE INDEX departments_name_key ON departments (lower(name));

CREATE TABLE positions (
  id         uuid        NOT NULL DEFAULT uuidv7(),
  name       text        NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT positions_pkey PRIMARY KEY (id),
  CONSTRAINT positions_name_valid CHECK (name = btrim(name) AND char_length(name) BETWEEN 1 AND 150)
);
CREATE UNIQUE INDEX positions_name_key ON positions (lower(name));

-- ─────────────────────────── konta i sesje (BetterAuth) ───────────────────────────
-- Samodzielnej rejestracji nie ma: konta zakłada administrator,
-- a pierwsze konto administratora tworzy seed (PROJEKT_BAZY.md, pkt 6).
CREATE TABLE users (
  id             uuid        NOT NULL DEFAULT uuidv7(),
  username       text        NOT NULL,
  first_name     text        NOT NULL,
  last_name      text        NOT NULL,
  name           text        NOT NULL,                  -- wymagane przez BetterAuth
  email          text        NOT NULL,                  -- wymagane przez BetterAuth
  email_verified boolean     NOT NULL DEFAULT false,    -- wymagane przez BetterAuth, bez weryfikacji
  image          text,                                  -- wymagane przez BetterAuth, nieużywane
  role           user_role   NOT NULL DEFAULT 'USER',
  is_active      boolean     NOT NULL DEFAULT true,     -- F06: dezaktywacja konta
  phone          text,
  office_number  text,
  department_id  uuid,
  position_id    uuid,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_username_key UNIQUE (username),
  CONSTRAINT users_email_key UNIQUE (email),
  CONSTRAINT users_department_fkey FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL,
  CONSTRAINT users_position_fkey FOREIGN KEY (position_id) REFERENCES positions (id) ON DELETE SET NULL,
  CONSTRAINT users_username_valid CHECK (username ~ '^[a-z0-9._]{3,30}$'),
  CONSTRAINT users_first_name_valid CHECK (first_name = btrim(first_name) AND char_length(first_name) BETWEEN 1 AND 100),
  CONSTRAINT users_last_name_valid CHECK (last_name = btrim(last_name) AND char_length(last_name) BETWEEN 1 AND 100),
  -- name powtarza imię i nazwisko; ograniczenie nie pozwala im się rozjechać.
  CONSTRAINT users_name_matches CHECK (name = first_name || ' ' || last_name),
  CONSTRAINT users_email_valid CHECK (email = lower(email) AND email ~ '^[^@\s]+@[^@\s]+$' AND char_length(email) <= 254),
  CONSTRAINT users_phone_valid CHECK (phone ~ '^\+?[0-9 ()-]{5,20}$'),
  CONSTRAINT users_office_number_valid CHECK (office_number = btrim(office_number) AND char_length(office_number) BETWEEN 1 AND 20)
);
CREATE INDEX users_department_idx ON users (department_id);
CREATE INDEX users_position_idx ON users (position_id);

CREATE TABLE sessions (
  id         uuid        NOT NULL DEFAULT uuidv7(),
  user_id    uuid        NOT NULL,
  token      text        NOT NULL,
  expires_at timestamptz NOT NULL,                      -- 30 min bezczynności
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),        -- od niego liczy się limit 12 h
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sessions_pkey PRIMARY KEY (id),
  CONSTRAINT sessions_one_per_user UNIQUE (user_id),
  CONSTRAINT sessions_token_key UNIQUE (token),
  CONSTRAINT sessions_user_fkey FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX sessions_expires_idx ON sessions (expires_at);

CREATE TABLE accounts (
  id                       uuid        NOT NULL DEFAULT uuidv7(),
  user_id                  uuid        NOT NULL,
  account_id               text        NOT NULL,
  provider_id              text        NOT NULL DEFAULT 'credential',
  password                 text        NOT NULL,        -- skrót Argon2id
  -- Pola logowania przez zewnętrzne usługi: wymagane przez BetterAuth, zawsze puste.
  access_token             text,
  refresh_token            text,
  id_token                 text,
  access_token_expires_at  timestamptz,
  refresh_token_expires_at timestamptz,
  scope                    text,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT accounts_pkey PRIMARY KEY (id),
  CONSTRAINT accounts_one_per_user UNIQUE (user_id),
  CONSTRAINT accounts_provider_account_key UNIQUE (provider_id, account_id),
  CONSTRAINT accounts_user_fkey FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  -- Tylko logowanie hasłem; hasło wyłącznie jako skrót Argon2id.
  CONSTRAINT accounts_credential_only CHECK (provider_id = 'credential'),
  CONSTRAINT accounts_password_hashed CHECK (password LIKE '$argon2id$%')
);

CREATE TABLE verifications (                            -- wymagana przez BetterAuth
  id         uuid        NOT NULL DEFAULT uuidv7(),
  identifier text        NOT NULL,
  value      text        NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT verifications_pkey PRIMARY KEY (id)
);
CREATE INDEX verifications_identifier_idx ON verifications (identifier);

-- ─────────────────────────── zgłoszenia ───────────────────────────
CREATE TABLE categories (
  id         uuid        NOT NULL DEFAULT uuidv7(),
  name       text        NOT NULL,
  is_active  boolean     NOT NULL DEFAULT true,         -- używanej kategorii nie można usunąć
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT categories_pkey PRIMARY KEY (id),
  CONSTRAINT categories_name_valid CHECK (name = btrim(name) AND char_length(name) BETWEEN 1 AND 100)
);
CREATE UNIQUE INDEX categories_name_key ON categories (lower(name));

CREATE TABLE tickets (
  id            uuid            NOT NULL DEFAULT uuidv7(),
  ticket_number bigint          NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1000),
  title         text            NOT NULL,
  description   text            NOT NULL,
  author_id     uuid            NOT NULL,
  assignee_id   uuid,
  category_id   uuid            NOT NULL,
  priority      ticket_priority NOT NULL,
  status        ticket_status   NOT NULL DEFAULT 'NEW',
  created_at    timestamptz     NOT NULL DEFAULT now(),
  updated_at    timestamptz     NOT NULL DEFAULT now(),
  started_at    timestamptz,
  completed_at  timestamptz,
  deleted_at    timestamptz,
  CONSTRAINT tickets_pkey PRIMARY KEY (id),
  CONSTRAINT tickets_number_key UNIQUE (ticket_number),
  CONSTRAINT tickets_author_fkey FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT tickets_assignee_fkey FOREIGN KEY (assignee_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT tickets_category_fkey FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
  CONSTRAINT tickets_title_valid CHECK (btrim(title) <> '' AND char_length(title) <= 255),
  CONSTRAINT tickets_description_valid CHECK (btrim(description) <> ''),
  -- Status i daty cyklu życia muszą do siebie pasować.
  CONSTRAINT tickets_lifecycle_consistent CHECK (
       (status = 'NEW'         AND assignee_id IS NULL     AND started_at IS NULL     AND completed_at IS NULL)
    OR (status = 'IN_PROGRESS' AND assignee_id IS NOT NULL AND started_at IS NOT NULL AND completed_at IS NULL)
    OR (status = 'CLOSED'      AND assignee_id IS NOT NULL AND started_at IS NOT NULL AND completed_at IS NOT NULL)
  ),
  CONSTRAINT tickets_dates_ordered CHECK (started_at >= created_at AND completed_at >= started_at),
  CONSTRAINT tickets_delete_only_new CHECK (deleted_at IS NULL OR status = 'NEW')
);
CREATE INDEX tickets_author_idx ON tickets (author_id, created_at DESC);
CREATE INDEX tickets_status_idx ON tickets (status, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX tickets_category_idx ON tickets (category_id);
CREATE INDEX tickets_assignee_idx ON tickets (assignee_id);

-- ─────────────────────────── blokada edycji (rozdz. 15.4) ───────────────────────────
CREATE TABLE ticket_locks (
  ticket_id  uuid        NOT NULL,                      -- PK: najwyżej jedna blokada na zgłoszenie
  locked_by  uuid        NOT NULL,
  lock_token uuid        NOT NULL DEFAULT gen_random_uuid(), -- losowy (v4), nie do zgadnięcia
  locked_at  timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '5 minutes',
  CONSTRAINT ticket_locks_pkey PRIMARY KEY (ticket_id),
  CONSTRAINT ticket_locks_ticket_fkey FOREIGN KEY (ticket_id) REFERENCES tickets (id) ON DELETE CASCADE,
  CONSTRAINT ticket_locks_user_fkey FOREIGN KEY (locked_by) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT ticket_locks_expiry_valid CHECK (expires_at > locked_at)
);
CREATE INDEX ticket_locks_user_idx ON ticket_locks (locked_by);

-- ─────────────────────────── historia (F19) ───────────────────────────
CREATE TABLE ticket_history (
  id           uuid              NOT NULL DEFAULT uuidv7(), -- rośnie z czasem
  ticket_id    uuid              NOT NULL,
  performed_by uuid              NOT NULL,
  event_type   ticket_event_type NOT NULL,
  created_at   timestamptz       NOT NULL DEFAULT now(),
  CONSTRAINT ticket_history_pkey PRIMARY KEY (id),
  CONSTRAINT ticket_history_ticket_fkey FOREIGN KEY (ticket_id) REFERENCES tickets (id) ON DELETE RESTRICT,
  CONSTRAINT ticket_history_user_fkey FOREIGN KEY (performed_by) REFERENCES users (id) ON DELETE RESTRICT
);
CREATE INDEX ticket_history_ticket_idx ON ticket_history (ticket_id, id);
CREATE INDEX ticket_history_user_idx ON ticket_history (performed_by);
-- Utworzenie, rozpoczęcie, zamknięcie i usunięcie zdarzają się najwyżej raz.
CREATE UNIQUE INDEX ticket_history_once_key ON ticket_history (ticket_id, event_type) WHERE event_type <> 'EDITED';

-- Jedna zmieniona wartość = jeden wiersz (zamiast dokumentu JSON).
CREATE TABLE ticket_history_changes (
  history_id uuid         NOT NULL,
  field      ticket_field NOT NULL,
  old_value  text,                                      -- NULL przy utworzeniu
  new_value  text         NOT NULL,                     -- dla kategorii: nazwa z chwili zmiany
  CONSTRAINT ticket_history_changes_pkey PRIMARY KEY (history_id, field),
  CONSTRAINT ticket_history_changes_history_fkey FOREIGN KEY (history_id) REFERENCES ticket_history (id) ON DELETE RESTRICT,
  CONSTRAINT ticket_history_changes_differs CHECK (old_value IS DISTINCT FROM new_value)
);

-- ─────────────────────────── powiadomienia (F18) ───────────────────────────
-- Zgłoszenie, rodzaj zdarzenia i datę wskazuje wpis historii.
CREATE TABLE notifications (
  recipient_id uuid        NOT NULL,
  history_id   uuid        NOT NULL,
  read_at      timestamptz,                             -- NULL = nieprzeczytane
  CONSTRAINT notifications_pkey PRIMARY KEY (recipient_id, history_id),
  CONSTRAINT notifications_recipient_fkey FOREIGN KEY (recipient_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT notifications_history_fkey FOREIGN KEY (history_id) REFERENCES ticket_history (id) ON DELETE RESTRICT
);
CREATE INDEX notifications_history_idx ON notifications (history_id);
CREATE INDEX notifications_unread_idx ON notifications (recipient_id) WHERE read_at IS NULL;

-- ─────────────────────────── reguły w wyzwalaczach ───────────────────────────
CREATE FUNCTION forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Operacja % na tabeli % jest zabroniona', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;

-- F19: historia jest tylko do dopisywania.
CREATE TRIGGER ticket_history_append_only BEFORE UPDATE OR DELETE ON ticket_history
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TRIGGER ticket_history_no_truncate BEFORE TRUNCATE ON ticket_history
  FOR EACH STATEMENT EXECUTE FUNCTION forbid_change();
CREATE TRIGGER ticket_history_changes_append_only BEFORE UPDATE OR DELETE ON ticket_history_changes
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TRIGGER ticket_history_changes_no_truncate BEFORE TRUNCATE ON ticket_history_changes
  FOR EACH STATEMENT EXECUTE FUNCTION forbid_change();

-- Kont się nie usuwa (dezaktywacja), zgłoszeń też nie (deleted_at).
CREATE TRIGGER users_no_delete BEFORE DELETE ON users
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TRIGGER tickets_no_delete BEFORE DELETE ON tickets
  FOR EACH ROW EXECUTE FUNCTION forbid_change();

-- System zawsze ma co najmniej jednego aktywnego administratora,
-- inaczej nikt nie mógłby zakładać kont.
CREATE FUNCTION keep_active_admin() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.role = 'ADMIN' AND OLD.is_active AND NOT (NEW.role = 'ADMIN' AND NEW.is_active) THEN
    -- FOR UPDATE: dwóch administratorów nie wyłączy się nawzajem jednocześnie.
    PERFORM 1 FROM users WHERE role = 'ADMIN' AND is_active AND id <> OLD.id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Nie można odebrać dostępu ostatniemu aktywnemu administratorowi'
        USING ERRCODE = 'restrict_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER users_keep_active_admin BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION keep_active_admin();

-- F09, F11–F13: dozwolone stany i przejścia zgłoszenia.
CREATE FUNCTION check_ticket_write() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'NEW' OR NEW.deleted_at IS NOT NULL THEN
      RAISE EXCEPTION 'Nowe zgłoszenie musi mieć status NEW' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;

  IF (NEW.id, NEW.ticket_number, NEW.author_id, NEW.created_at)
     IS DISTINCT FROM (OLD.id, OLD.ticket_number, OLD.author_id, OLD.created_at) THEN
    RAISE EXCEPTION 'Numeru, autora i daty utworzenia nie można zmienić' USING ERRCODE = 'check_violation';
  END IF;

  IF OLD.status = 'CLOSED' OR OLD.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Zgłoszenie zamknięte lub usunięte jest tylko do odczytu' USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.status <> OLD.status AND NOT (
       (OLD.status = 'NEW' AND NEW.status = 'IN_PROGRESS')
    OR (OLD.status = 'IN_PROGRESS' AND NEW.status = 'CLOSED')) THEN
    RAISE EXCEPTION 'Niedozwolona zmiana statusu: % -> %', OLD.status, NEW.status USING ERRCODE = 'check_violation';
  END IF;

  IF (OLD.status <> 'NEW' OR NEW.status <> 'NEW')
     AND (NEW.title, NEW.description, NEW.category_id, NEW.priority)
         IS DISTINCT FROM (OLD.title, OLD.description, OLD.category_id, OLD.priority) THEN
    RAISE EXCEPTION 'Treść można edytować tylko przy statusie NEW' USING ERRCODE = 'check_violation';
  END IF;

  IF OLD.status <> 'NEW' AND NEW.started_at IS DISTINCT FROM OLD.started_at THEN
    RAISE EXCEPTION 'Daty rozpoczęcia nie można zmienić' USING ERRCODE = 'check_violation';
  END IF;

  IF OLD.status = 'NEW' AND NEW.status = 'IN_PROGRESS' THEN
    IF NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.assignee_id AND role = 'ADMIN' AND is_active) THEN
      RAISE EXCEPTION 'Realizację rozpoczyna aktywny administrator' USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  -- Aktywna blokada edycji wstrzymuje rozpoczęcie realizacji.
  IF OLD.status = 'NEW' AND NEW.status = 'IN_PROGRESS'
     AND EXISTS (SELECT 1 FROM ticket_locks WHERE ticket_id = NEW.id AND expires_at > clock_timestamp()) THEN
    RAISE EXCEPTION 'Zgłoszenie jest właśnie edytowane' USING ERRCODE = 'lock_not_available';
  END IF;

  RETURN NEW;
END;
$$;
CREATE TRIGGER check_ticket_write BEFORE INSERT OR UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION check_ticket_write();

-- Blokadę dostaje tylko autor zgłoszenia o statusie NEW. FOR NO KEY UPDATE
-- ustawia w kolejce równoczesne "zacznij edycję" i "zacznij realizację".
CREATE FUNCTION check_ticket_lock() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ticket tickets%ROWTYPE;
BEGIN
  SELECT * INTO ticket FROM tickets WHERE id = NEW.ticket_id FOR NO KEY UPDATE;
  IF ticket.status <> 'NEW' OR ticket.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Tego zgłoszenia nie można edytować' USING ERRCODE = 'check_violation';
  END IF;
  IF ticket.author_id <> NEW.locked_by THEN
    RAISE EXCEPTION 'Blokadę może założyć tylko autor' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER check_ticket_lock BEFORE INSERT OR UPDATE ON ticket_locks
  FOR EACH ROW EXECUTE FUNCTION check_ticket_lock();

COMMIT;
