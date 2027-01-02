-- Verification is limited to billing mail; no login authority or enrollment change.
CREATE TABLE v2_billing_email_preferences (
 uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 verified_email text NOT NULL CHECK(length(verified_email) BETWEEN 3 AND 180),
 locale text NOT NULL CHECK(locale IN ('ar','en')),
 enabled boolean NOT NULL DEFAULT true,
 verified_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE v2_billing_email_deliveries (
 uid text NOT NULL,
 order_id text NOT NULL,
 expires_at bigint NOT NULL,
 attempts integer NOT NULL DEFAULT 1 CHECK(attempts BETWEEN 1 AND 8),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','queued','review')),
 next_attempt_at timestamptz NOT NULL DEFAULT clock_timestamp()+interval '10 minutes',
 PRIMARY KEY(uid,order_id,expires_at),
 FOREIGN KEY(uid,order_id,expires_at) REFERENCES v2_billing_expiry_notices(uid,order_id,expires_at) ON DELETE RESTRICT
);
