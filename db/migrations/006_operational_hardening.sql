-- Additive operational records. Historical program/payment tables remain unchanged.
ALTER TABLE users ADD COLUMN email_verified boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN disabled_at timestamptz;
ALTER TABLE media_uploads ADD COLUMN consent_withdrawn_at timestamptz;
ALTER TABLE lookbook_images ADD COLUMN source_upload_id uuid REFERENCES media_uploads(id);
CREATE INDEX lookbook_source_upload_idx ON lookbook_images(source_upload_id) WHERE source_upload_id IS NOT NULL;

CREATE TABLE notification_preferences (
 user_id uuid PRIMARY KEY REFERENCES users(id), appointment_email boolean NOT NULL DEFAULT false,
 consent_version text, updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(NOT appointment_email OR consent_version IS NOT NULL)
);
CREATE TABLE consent_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id),
 purpose text NOT NULL CHECK(purpose='appointment_email'), granted boolean NOT NULL,
 version text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE delivery_outbox (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id),
 appointment_id uuid REFERENCES appointments(id), event_id uuid REFERENCES salon_events(id),
 kind text NOT NULL CHECK(kind IN ('appointment_status','appointment_reminder','event_cancelled')),
 appointment_status text, dedupe_key text NOT NULL UNIQUE,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','sent','captured','skipped','failed','needs_review')),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts>=0), available_at timestamptz NOT NULL DEFAULT now(),
 lease_token uuid, lease_until timestamptz, first_attempt_at timestamptz, completed_at timestamptz,
 provider_id text, last_error_code text, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK((kind IN ('appointment_status','appointment_reminder') AND appointment_id IS NOT NULL AND event_id IS NULL)
  OR (kind='event_cancelled' AND event_id IS NOT NULL AND appointment_id IS NULL))
);
CREATE INDEX delivery_outbox_pending_idx ON delivery_outbox(available_at) WHERE status IN ('pending','processing');
CREATE TABLE privacy_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id),
 status text NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','reviewing','awaiting_external','declined')),
 customer_note text NOT NULL DEFAULT '', response_note text NOT NULL DEFAULT '',
 reviewed_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX privacy_requests_one_open ON privacy_requests(user_id) WHERE status<>'declined';

-- Records of money already handled at the salon/POS. These tables never charge a card.
CREATE TABLE salon_payments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), appointment_id uuid NOT NULL REFERENCES appointments(id),
 customer_id uuid NOT NULL REFERENCES users(id), amount_cents integer NOT NULL CHECK(amount_cents>0),
 currency text NOT NULL DEFAULT 'usd' CHECK(currency='usd'), method text NOT NULL CHECK(method IN ('cash','external_card')),
 external_reference text, received_at timestamptz NOT NULL, recorded_by uuid NOT NULL REFERENCES users(id),
 idempotency_key uuid NOT NULL UNIQUE, request_hash text NOT NULL, note text NOT NULL DEFAULT '',
 voided_at timestamptz, void_reason text, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(method<>'external_card' OR (external_reference IS NOT NULL AND length(external_reference)>0))
);
CREATE UNIQUE INDEX salon_payments_one_active ON salon_payments(appointment_id) WHERE voided_at IS NULL;
CREATE UNIQUE INDEX salon_payments_external_reference ON salon_payments(external_reference) WHERE external_reference IS NOT NULL;
CREATE TABLE salon_refunds (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), payment_id uuid NOT NULL REFERENCES salon_payments(id),
 amount_cents integer NOT NULL CHECK(amount_cents>0), external_reference text, refunded_at timestamptz NOT NULL,
 recorded_by uuid NOT NULL REFERENCES users(id), reason text NOT NULL, idempotency_key uuid NOT NULL UNIQUE,
 request_hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX salon_refunds_external_reference ON salon_refunds(external_reference) WHERE external_reference IS NOT NULL;
CREATE INDEX salon_payments_customer_idx ON salon_payments(customer_id,received_at DESC);
