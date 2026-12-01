-- Ticket.io database (PostgreSQL 18+, because of uuidv7()). Description of decisions: docs/baza/PROJEKT_BAZY.md.
-- Content comes from docs/baza/schemat.sql (without BEGIN and COMMIT, because Prisma runs the migration in one transaction).
-- When you change one, change the other.


-- ─────────────────────────── enum types ───────────────────────────
-- Only sets that follow from the system rules. Dictionaries edited
-- by the administrator (departments, positions, categories) are tables.
CREATE TYPE user_role         AS ENUM ('USER', 'ADMIN');
CREATE TYPE ticket_priority   AS ENUM ('LOW', 'NORMAL', 'HIGH', 'CRITICAL');
CREATE TYPE ticket_event_type AS ENUM ('CREATED', 'EDITED', 'STARTED', 'CLOSED', 'DELETED');
CREATE TYPE ticket_field      AS ENUM ('TITLE', 'DESCRIPTION', 'CATEGORY', 'PRIORITY');

-- ─────────────────────────── organization ───────────────────────────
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

-- ─────────────────────────── accounts and sessions (BetterAuth) ───────────────────────────
-- There is no self-registration: the administrator creates accounts,
-- and the seed creates the first administrator account (PROJEKT_BAZY.md, point 6).
CREATE TABLE users (
  id             uuid        NOT NULL DEFAULT uuidv7(),
  first_name    text        NOT NULL,
  last_name      text        NOT NULL,
  name           text        NOT NULL,                  -- required by BetterAuth
  email          text        NOT NULL,                  -- also the login; required by BetterAuth
  email_verified boolean     NOT NULL DEFAULT false,    -- required by BetterAuth, no verification
  image          text,                                  -- required by BetterAuth, unused
  role           user_role   NOT NULL DEFAULT 'USER',
  is_active      boolean     NOT NULL DEFAULT true,     -- F06: account deactivation
  phone          text,
  office_number  text,
  department_id  uuid,
  position_id    uuid,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_email_key UNIQUE (email),
  CONSTRAINT users_department_fkey FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL,
  CONSTRAINT users_position_fkey FOREIGN KEY (position_id) REFERENCES positions (id) ON DELETE SET NULL,
  CONSTRAINT users_first_name_valid CHECK (first_name = btrim(first_name) AND char_length(first_name) BETWEEN 1 AND 100),
  CONSTRAINT users_last_name_valid CHECK (last_name = btrim(last_name) AND char_length(last_name) BETWEEN 1 AND 100),
  -- name repeats the first and last name; the constraint keeps them from diverging.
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
  expires_at timestamptz NOT NULL,                      -- 30 min of inactivity
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),        -- the 12 h limit is counted from it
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
  password                 text        NOT NULL,        -- Argon2id hash
  -- Fields for sign-in through external services: required by BetterAuth, always empty.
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
  -- Password sign-in only; the password only as an Argon2id hash.
  CONSTRAINT accounts_credential_only CHECK (provider_id = 'credential'),
  CONSTRAINT accounts_password_hashed CHECK (password LIKE '$argon2id$%')
);

CREATE TABLE verifications (                            -- required by BetterAuth
  id         uuid        NOT NULL DEFAULT uuidv7(),
  identifier text        NOT NULL,
  value      text        NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT verifications_pkey PRIMARY KEY (id)
);
CREATE INDEX verifications_identifier_idx ON verifications (identifier);

-- ─────────────────────────── tickets ───────────────────────────
CREATE TABLE categories (
  id         uuid        NOT NULL DEFAULT uuidv7(),
  name       text        NOT NULL,
  is_active  boolean     NOT NULL DEFAULT true,         -- a category in use cannot be deleted
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT categories_pkey PRIMARY KEY (id),
  CONSTRAINT categories_name_valid CHECK (name = btrim(name) AND char_length(name) BETWEEN 1 AND 100)
);
CREATE UNIQUE INDEX categories_name_key ON categories (lower(name));

CREATE TABLE tickets (
  id            uuid            NOT NULL DEFAULT uuidv7(),
  ticket_number integer         NOT NULL GENERATED ALWAYS AS IDENTITY,
  title         text            NOT NULL,
  description   text            NOT NULL,
  author_id     uuid            NOT NULL,
  assignee_id   uuid,
  category_id   uuid            NOT NULL,
  priority      ticket_priority NOT NULL,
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
  CONSTRAINT tickets_description_valid CHECK (btrim(description) <> '' AND char_length(description) <= 3000),
  -- We do not store the status, it follows from the dates: without started_at the ticket is
  -- sent, with started_at in progress, with completed_at closed.
  CONSTRAINT tickets_assignee_with_start CHECK ((assignee_id IS NULL) = (started_at IS NULL)),
  CONSTRAINT tickets_completed_after_start CHECK (completed_at IS NULL OR started_at IS NOT NULL),
  CONSTRAINT tickets_dates_ordered CHECK (started_at >= created_at AND completed_at >= started_at),
  CONSTRAINT tickets_delete_only_new CHECK (deleted_at IS NULL OR started_at IS NULL)
);
CREATE INDEX tickets_author_idx ON tickets (author_id, created_at DESC);
-- Lists of active tickets and the archive (F10, F20).
CREATE INDEX tickets_active_idx ON tickets (created_at DESC) WHERE completed_at IS NULL AND deleted_at IS NULL;
CREATE INDEX tickets_archive_idx ON tickets (created_at DESC) WHERE completed_at IS NOT NULL;
CREATE INDEX tickets_category_idx ON tickets (category_id);
CREATE INDEX tickets_assignee_idx ON tickets (assignee_id);

-- ─────────────────────────── edit lock (ch. 15.4) ───────────────────────────
CREATE TABLE ticket_locks (
  ticket_id  uuid        NOT NULL,                      -- PK: at most one lock per ticket
  locked_by  uuid        NOT NULL,
  lock_token uuid        NOT NULL DEFAULT gen_random_uuid(), -- random (v4), not guessable
  locked_at  timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '5 minutes',
  CONSTRAINT ticket_locks_pkey PRIMARY KEY (ticket_id),
  CONSTRAINT ticket_locks_ticket_fkey FOREIGN KEY (ticket_id) REFERENCES tickets (id) ON DELETE CASCADE,
  CONSTRAINT ticket_locks_user_fkey FOREIGN KEY (locked_by) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT ticket_locks_expiry_valid CHECK (expires_at > locked_at)
);
CREATE INDEX ticket_locks_user_idx ON ticket_locks (locked_by);

-- ─────────────────────────── history (F19) ───────────────────────────
CREATE TABLE ticket_history (
  id           uuid              NOT NULL DEFAULT uuidv7(), -- grows over time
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
-- Creation, start, closing and deletion happen at most once.
CREATE UNIQUE INDEX ticket_history_once_key ON ticket_history (ticket_id, event_type) WHERE event_type <> 'EDITED';

-- One changed value = one row (instead of a JSON document).
CREATE TABLE ticket_history_changes (
  history_id uuid         NOT NULL,
  field      ticket_field NOT NULL,
  old_value  text,                                      -- NULL on creation
  new_value  text         NOT NULL,                     -- for a category: the name at the time of the change
  CONSTRAINT ticket_history_changes_pkey PRIMARY KEY (history_id, field),
  CONSTRAINT ticket_history_changes_history_fkey FOREIGN KEY (history_id) REFERENCES ticket_history (id) ON DELETE RESTRICT,
  CONSTRAINT ticket_history_changes_differs CHECK (old_value IS DISTINCT FROM new_value)
);

-- ─────────────────────────── notifications (F18) ───────────────────────────
-- The history entry points to the ticket, the event type and the date.
CREATE TABLE notifications (
  recipient_id uuid        NOT NULL,
  history_id   uuid        NOT NULL,
  read_at      timestamptz,                             -- NULL = unread
  CONSTRAINT notifications_pkey PRIMARY KEY (recipient_id, history_id),
  CONSTRAINT notifications_recipient_fkey FOREIGN KEY (recipient_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT notifications_history_fkey FOREIGN KEY (history_id) REFERENCES ticket_history (id) ON DELETE RESTRICT
);
CREATE INDEX notifications_history_idx ON notifications (history_id);
CREATE INDEX notifications_unread_idx ON notifications (recipient_id) WHERE read_at IS NULL;

-- ─────────────────────────── rules in triggers ───────────────────────────
CREATE FUNCTION forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Operacja % na tabeli % jest zabroniona', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;

-- F19: history is append-only.
CREATE TRIGGER ticket_history_append_only BEFORE UPDATE OR DELETE ON ticket_history
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TRIGGER ticket_history_no_truncate BEFORE TRUNCATE ON ticket_history
  FOR EACH STATEMENT EXECUTE FUNCTION forbid_change();
CREATE TRIGGER ticket_history_changes_append_only BEFORE UPDATE OR DELETE ON ticket_history_changes
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TRIGGER ticket_history_changes_no_truncate BEFORE TRUNCATE ON ticket_history_changes
  FOR EACH STATEMENT EXECUTE FUNCTION forbid_change();

-- Accounts are not deleted (deactivation), neither are tickets (deleted_at).
CREATE TRIGGER users_no_delete BEFORE DELETE ON users
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TRIGGER tickets_no_delete BEFORE DELETE ON tickets
  FOR EACH ROW EXECUTE FUNCTION forbid_change();

-- The system always has at least one active administrator,
-- otherwise nobody could create accounts.
CREATE FUNCTION keep_active_admin() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.role = 'ADMIN' AND OLD.is_active AND NOT (NEW.role = 'ADMIN' AND NEW.is_active) THEN
    -- FOR UPDATE: two administrators cannot disable each other at the same time.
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

-- F09, F11–F13: allowed states and transitions of a ticket.
CREATE FUNCTION check_ticket_write() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.started_at IS NOT NULL OR NEW.completed_at IS NOT NULL OR NEW.deleted_at IS NOT NULL THEN
      RAISE EXCEPTION 'Nowe zgłoszenie nie może być rozpoczęte, zamknięte ani usunięte'
        USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;

  IF (NEW.id, NEW.ticket_number, NEW.author_id, NEW.created_at)
     IS DISTINCT FROM (OLD.id, OLD.ticket_number, OLD.author_id, OLD.created_at) THEN
    RAISE EXCEPTION 'Numeru, autora i daty utworzenia nie można zmienić' USING ERRCODE = 'check_violation';
  END IF;

  IF OLD.completed_at IS NOT NULL OR OLD.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Zgłoszenie zamknięte lub usunięte jest tylko do odczytu' USING ERRCODE = 'check_violation';
  END IF;

  -- Also when both dates are set in one operation.
  IF OLD.started_at IS NULL AND NEW.completed_at IS NOT NULL THEN
    RAISE EXCEPTION 'Nie można zamknąć zgłoszenia przed rozpoczęciem realizacji'
      USING ERRCODE = 'check_violation';
  END IF;

  IF OLD.started_at IS NOT NULL AND NEW.started_at IS DISTINCT FROM OLD.started_at THEN
    RAISE EXCEPTION 'Daty rozpoczęcia nie można zmienić ani usunąć' USING ERRCODE = 'check_violation';
  END IF;

  IF (OLD.started_at IS NOT NULL OR NEW.started_at IS NOT NULL)
     AND (NEW.title, NEW.description, NEW.category_id, NEW.priority)
         IS DISTINCT FROM (OLD.title, OLD.description, OLD.category_id, OLD.priority) THEN
    RAISE EXCEPTION 'Treść można edytować tylko przed rozpoczęciem realizacji' USING ERRCODE = 'check_violation';
  END IF;

  -- Starting work.
  IF OLD.started_at IS NULL AND NEW.started_at IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.assignee_id AND role = 'ADMIN' AND is_active) THEN
      RAISE EXCEPTION 'Realizację rozpoczyna aktywny administrator' USING ERRCODE = 'check_violation';
    END IF;

    -- An active edit lock holds back the start.
    IF EXISTS (SELECT 1 FROM ticket_locks WHERE ticket_id = NEW.id AND expires_at > clock_timestamp()) THEN
      RAISE EXCEPTION 'Zgłoszenie jest właśnie edytowane' USING ERRCODE = 'lock_not_available';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
CREATE TRIGGER check_ticket_write BEFORE INSERT OR UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION check_ticket_write();

-- Only the author of a ticket that has not started gets the lock. FOR NO KEY UPDATE
-- queues the concurrent "start editing" and "start working".
CREATE FUNCTION check_ticket_lock() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ticket tickets%ROWTYPE;
BEGIN
  SELECT * INTO ticket FROM tickets WHERE id = NEW.ticket_id FOR NO KEY UPDATE;
  IF ticket.started_at IS NOT NULL OR ticket.deleted_at IS NOT NULL THEN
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

