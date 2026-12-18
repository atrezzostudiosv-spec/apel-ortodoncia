-- APEL Connect — SCHEMA PREPARATORY / NOT DEPLOYED
-- Requires an isolated, clinic-authorized Supabase project.
-- NO personal data should be inserted until security/legal review.
-- Keep apel_private OUT of Supabase exposed schemas.
BEGIN;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE SCHEMA IF NOT EXISTS apel_private;
REVOKE ALL ON SCHEMA apel_private FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA apel_private REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA apel_private REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS apel_private.units (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 code text NOT NULL UNIQUE CHECK(code IN ('dental','ortodoncia')),
 title text NOT NULL CHECK(length(title) BETWEEN 3 AND 80),
 timezone text NOT NULL DEFAULT 'America/El_Salvador',
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS apel_private.resources (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 unit_id uuid NOT NULL REFERENCES apel_private.units(id),
 label text NOT NULL CHECK(length(label) BETWEEN 2 AND 120),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (id,unit_id)
);

CREATE TABLE IF NOT EXISTS apel_private.services (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 unit_id uuid NOT NULL REFERENCES apel_private.units(id),
 label text NOT NULL CHECK(length(label) BETWEEN 2 AND 120),
 duration_minutes integer NOT NULL CHECK(duration_minutes BETWEEN 15 AND 180 AND duration_minutes % 15 = 0),
 active boolean NOT NULL DEFAULT true,
 UNIQUE (id,unit_id)
);

-- Staff/service restrictions can be configured later. Do not invent who does what.
CREATE TABLE IF NOT EXISTS apel_private.resource_services (
 resource_id uuid NOT NULL REFERENCES apel_private.resources(id),
 service_id uuid NOT NULL REFERENCES apel_private.services(id),
 PRIMARY KEY(resource_id,service_id)
);

-- ISO weekday: 1=Monday ... 7=Sunday, local time in units.timezone.
CREATE TABLE IF NOT EXISTS apel_private.opening_rules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 resource_id uuid NOT NULL REFERENCES apel_private.resources(id),
 weekday smallint NOT NULL CHECK(weekday BETWEEN 1 AND 7),
 opens time NOT NULL,
 closes time NOT NULL,
 CHECK(opens < closes)
);
CREATE INDEX IF NOT EXISTS apel_opening_resource_day_idx ON apel_private.opening_rules(resource_id,weekday);

CREATE TABLE IF NOT EXISTS apel_private.time_off (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 resource_id uuid NOT NULL REFERENCES apel_private.resources(id),
 starts_at timestamptz NOT NULL,
 ends_at timestamptz NOT NULL,
 CHECK(starts_at<ends_at)
);
CREATE INDEX IF NOT EXISTS apel_timeoff_resource_idx ON apel_private.time_off(resource_id,starts_at);

-- No names, diagnoses, clinical notes or appointments inserted by the migration.
CREATE TABLE IF NOT EXISTS apel_private.appointments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 unit_id uuid NOT NULL REFERENCES apel_private.units(id),
 resource_id uuid NOT NULL,
 service_id uuid NOT NULL,
 starts_at timestamptz NOT NULL,
 ends_at timestamptz NOT NULL,
 source text NOT NULL DEFAULT 'web' CHECK(source IN ('web','phone','whatsapp','walk_in')),
 status text NOT NULL DEFAULT 'scheduled'
  CHECK(status IN ('scheduled','confirmed','cancelled','completed','noshow')),
 patient_name text NOT NULL CHECK(length(patient_name) BETWEEN 2 AND 120),
 phone_e164 text CHECK(phone_e164 IS NULL OR phone_e164 ~ '^[+][1-9][0-9]{7,14}
 whatsapp_opt_in boolean NOT NULL DEFAULT false,
 whatsapp_opt_in_at timestamptz,
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 idempotency_key uuid UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(starts_at<ends_at),
 CHECK(whatsapp_opt_in=false OR (whatsapp_opt_in_at IS NOT NULL AND phone_e164 IS NOT NULL)),
 FOREIGN KEY(resource_id,unit_id) REFERENCES apel_private.resources(id,unit_id),
 FOREIGN KEY(service_id,unit_id) REFERENCES apel_private.services(id,unit_id),
 CONSTRAINT apel_appointment_no_overlap EXCLUDE USING gist(
  resource_id WITH =,
  tstzrange(starts_at,ends_at,'[)') WITH &&
 ) WHERE(status IN ('scheduled','confirmed'))
);

CREATE INDEX IF NOT EXISTS apel_appointments_unit_starts_idx ON apel_private.appointments(unit_id,starts_at);
CREATE INDEX IF NOT EXISTS apel_appointments_resource_starts_idx ON apel_private.appointments(resource_id,starts_at);

CREATE TABLE IF NOT EXISTS apel_private.staff_accounts (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 unit_id uuid NOT NULL REFERENCES apel_private.units(id),
 role text NOT NULL CHECK(role IN ('reception','manager')),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,unit_id)
);

CREATE TABLE IF NOT EXISTS apel_private.message_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 appointment_id uuid NOT NULL REFERENCES apel_private.appointments(id) ON DELETE CASCADE,
 appointment_revision integer NOT NULL,
 kind text NOT NULL CHECK(kind IN ('confirmation','reminder')),
 due_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','failed','cancelled')),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 20),
 provider_message_id text,
 last_error_code text,
 created_at timestamptz NOT NULL DEFAULT now(),
 sent_at timestamptz,
 UNIQUE(appointment_id,appointment_revision,kind)
);
CREATE INDEX IF NOT EXISTS apel_jobs_due_idx ON apel_private.message_jobs(due_at) WHERE status IN ('queued','failed');

-- Keep audit entries free of patient details, full payloads or tokens.
CREATE TABLE IF NOT EXISTS apel_private.audit_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor_id uuid,
 event_type text NOT NULL CHECK(length(event_type) BETWEEN 3 AND 80),
 appointment_id uuid,
 occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS apel_private.webhook_events (
 provider_event_id text PRIMARY KEY,
 event_type text NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE apel_private.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.resource_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.opening_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.time_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.staff_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.message_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.webhook_events ENABLE ROW LEVEL SECURITY;

-- NO public/anon/authenticated access: server endpoints must explicitly
-- authenticate and authorize users before using privileged DB operations.
-- The REST Data API must not expose apel_private.
COMMIT;
),
 whatsapp_opt_in boolean NOT NULL DEFAULT false,
 whatsapp_opt_in_at timestamptz,
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 idempotency_key uuid UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(starts_at<ends_at),
 CHECK(whatsapp_opt_in=false OR (whatsapp_opt_in_at IS NOT NULL AND phone_e164 IS NOT NULL)),
 FOREIGN KEY(resource_id,unit_id) REFERENCES apel_private.resources(id,unit_id),
 FOREIGN KEY(service_id,unit_id) REFERENCES apel_private.services(id,unit_id),
 CONSTRAINT apel_appointment_no_overlap EXCLUDE USING gist(
  resource_id WITH =,
  tstzrange(starts_at,ends_at,'[)') WITH &&
 ) WHERE(status IN ('scheduled','confirmed'))
);

CREATE INDEX IF NOT EXISTS apel_appointments_unit_starts_idx ON apel_private.appointments(unit_id,starts_at);
CREATE INDEX IF NOT EXISTS apel_appointments_resource_starts_idx ON apel_private.appointments(resource_id,starts_at);

CREATE TABLE IF NOT EXISTS apel_private.staff_accounts (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 unit_id uuid NOT NULL REFERENCES apel_private.units(id),
 role text NOT NULL CHECK(role IN ('reception','manager')),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,unit_id)
);

CREATE TABLE IF NOT EXISTS apel_private.message_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 appointment_id uuid NOT NULL REFERENCES apel_private.appointments(id) ON DELETE CASCADE,
 appointment_revision integer NOT NULL,
 kind text NOT NULL CHECK(kind IN ('confirmation','reminder')),
 due_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','failed','cancelled')),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 20),
 provider_message_id text,
 last_error_code text,
 created_at timestamptz NOT NULL DEFAULT now(),
 sent_at timestamptz,
 UNIQUE(appointment_id,appointment_revision,kind)
);
CREATE INDEX IF NOT EXISTS apel_jobs_due_idx ON apel_private.message_jobs(due_at) WHERE status IN ('queued','failed');

-- Keep audit entries free of patient details, full payloads or tokens.
CREATE TABLE IF NOT EXISTS apel_private.audit_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor_id uuid,
 event_type text NOT NULL CHECK(length(event_type) BETWEEN 3 AND 80),
 appointment_id uuid,
 occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS apel_private.webhook_events (
 provider_event_id text PRIMARY KEY,
 event_type text NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE apel_private.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.resource_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.opening_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.time_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.staff_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.message_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.webhook_events ENABLE ROW LEVEL SECURITY;

-- NO public/anon/authenticated access: server endpoints must explicitly
-- authenticate and authorize users before using privileged DB operations.
-- The REST Data API must not expose apel_private.
COMMIT;
),
 whatsapp_opt_in boolean NOT NULL DEFAULT false,
 whatsapp_opt_in_at timestamptz,
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 idempotency_key uuid UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(starts_at<ends_at),
 CHECK(whatsapp_opt_in=false OR (whatsapp_opt_in_at IS NOT NULL AND phone_e164 IS NOT NULL)),
 FOREIGN KEY(resource_id,unit_id) REFERENCES apel_private.resources(id,unit_id),
 FOREIGN KEY(service_id,unit_id) REFERENCES apel_private.services(id,unit_id),
 CONSTRAINT apel_appointment_no_overlap EXCLUDE USING gist(
  resource_id WITH =,
  tstzrange(starts_at,ends_at,'[)') WITH &&
 ) WHERE(status IN ('scheduled','confirmed'))
);

CREATE INDEX IF NOT EXISTS apel_appointments_unit_starts_idx ON apel_private.appointments(unit_id,starts_at);
CREATE INDEX IF NOT EXISTS apel_appointments_resource_starts_idx ON apel_private.appointments(resource_id,starts_at);

CREATE TABLE IF NOT EXISTS apel_private.staff_accounts (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 unit_id uuid NOT NULL REFERENCES apel_private.units(id),
 role text NOT NULL CHECK(role IN ('reception','manager')),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,unit_id)
);

CREATE TABLE IF NOT EXISTS apel_private.message_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 appointment_id uuid NOT NULL REFERENCES apel_private.appointments(id) ON DELETE CASCADE,
 appointment_revision integer NOT NULL,
 kind text NOT NULL CHECK(kind IN ('confirmation','reminder')),
 due_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','failed','cancelled')),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 20),
 provider_message_id text,
 last_error_code text,
 created_at timestamptz NOT NULL DEFAULT now(),
 sent_at timestamptz,
 UNIQUE(appointment_id,appointment_revision,kind)
);
CREATE INDEX IF NOT EXISTS apel_jobs_due_idx ON apel_private.message_jobs(due_at) WHERE status IN ('queued','failed');

-- Keep audit entries free of patient details, full payloads or tokens.
CREATE TABLE IF NOT EXISTS apel_private.audit_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor_id uuid,
 event_type text NOT NULL CHECK(length(event_type) BETWEEN 3 AND 80),
 appointment_id uuid,
 occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS apel_private.webhook_events (
 provider_event_id text PRIMARY KEY,
 event_type text NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE apel_private.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.resource_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.opening_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.time_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.staff_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.message_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.webhook_events ENABLE ROW LEVEL SECURITY;

-- NO public/anon/authenticated access: server endpoints must explicitly
-- authenticate and authorize users before using privileged DB operations.
-- The REST Data API must not expose apel_private.
COMMIT;
),
 whatsapp_opt_in boolean NOT NULL DEFAULT false,
 whatsapp_opt_in_at timestamptz,
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 idempotency_key uuid UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(starts_at<ends_at),
 CHECK(whatsapp_opt_in=false OR (whatsapp_opt_in_at IS NOT NULL AND phone_e164 IS NOT NULL)),
 FOREIGN KEY(resource_id,unit_id) REFERENCES apel_private.resources(id,unit_id),
 FOREIGN KEY(service_id,unit_id) REFERENCES apel_private.services(id,unit_id),
 CONSTRAINT apel_appointment_no_overlap EXCLUDE USING gist(
  resource_id WITH =,
  tstzrange(starts_at,ends_at,'[)') WITH &&
 ) WHERE(status IN ('scheduled','confirmed'))
);

CREATE INDEX IF NOT EXISTS apel_appointments_unit_starts_idx ON apel_private.appointments(unit_id,starts_at);
CREATE INDEX IF NOT EXISTS apel_appointments_resource_starts_idx ON apel_private.appointments(resource_id,starts_at);

CREATE TABLE IF NOT EXISTS apel_private.staff_accounts (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 unit_id uuid NOT NULL REFERENCES apel_private.units(id),
 role text NOT NULL CHECK(role IN ('reception','manager')),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,unit_id)
);

CREATE TABLE IF NOT EXISTS apel_private.message_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 appointment_id uuid NOT NULL REFERENCES apel_private.appointments(id) ON DELETE CASCADE,
 appointment_revision integer NOT NULL,
 kind text NOT NULL CHECK(kind IN ('confirmation','reminder')),
 due_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','failed','cancelled')),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 20),
 provider_message_id text,
 last_error_code text,
 created_at timestamptz NOT NULL DEFAULT now(),
 sent_at timestamptz,
 UNIQUE(appointment_id,appointment_revision,kind)
);
CREATE INDEX IF NOT EXISTS apel_jobs_due_idx ON apel_private.message_jobs(due_at) WHERE status IN ('queued','failed');

-- Keep audit entries free of patient details, full payloads or tokens.
CREATE TABLE IF NOT EXISTS apel_private.audit_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor_id uuid,
 event_type text NOT NULL CHECK(length(event_type) BETWEEN 3 AND 80),
 appointment_id uuid,
 occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS apel_private.webhook_events (
 provider_event_id text PRIMARY KEY,
 event_type text NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE apel_private.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.resource_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.opening_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.time_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.staff_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.message_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE apel_private.webhook_events ENABLE ROW LEVEL SECURITY;

-- NO public/anon/authenticated access: server endpoints must explicitly
-- authenticate and authorize users before using privileged DB operations.
-- The REST Data API must not expose apel_private.
COMMIT;
