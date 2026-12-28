-- Academy 2.0 additive entitlement control; draft only until an independent activation review.
-- Existing records, users, subscriptions, progress, credentials, and five migrations remain intact.
CREATE TABLE v2_access_config (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 enabled boolean NOT NULL DEFAULT false,
 revision bigint NOT NULL DEFAULT 0 CHECK(revision >= 0),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
INSERT INTO v2_access_config(singleton) VALUES(true);
-- Commercial plan drafts are separate from legacy records and cannot be assigned to users.
CREATE TABLE v2_plan_drafts (
 id text PRIMARY KEY CHECK(id ~ '^v2-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'),
 name text NOT NULL CHECK(length(btrim(name)) BETWEEN 1 AND 80),
 description text NOT NULL CHECK(length(description)<=400),
 currency text NOT NULL CHECK(currency IN ('MAD','USD','EUR','SAR')),
 price_minor integer NOT NULL CHECK(price_minor BETWEEN 0 AND 1000000000),
 duration_days integer NOT NULL CHECK(duration_days BETWEEN 1 AND 3650),
 archived boolean NOT NULL DEFAULT false,
 revision bigint NOT NULL CHECK(revision>=1),
 created_by text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE v2_entitlement_profiles (
 profile_key text PRIMARY KEY,
 plan_id text,
 draft_plan_id text REFERENCES v2_plan_drafts(id) ON DELETE RESTRICT,
 record_kind text GENERATED ALWAYS AS (CASE WHEN plan_id IS NULL THEN NULL::text ELSE 'plan'::text END) STORED,
 revision bigint NOT NULL DEFAULT 0 CHECK(revision >= 0),
 published boolean NOT NULL DEFAULT false,
 all_tracks boolean NOT NULL DEFAULT false,
 daily_minutes integer CHECK(daily_minutes BETWEEN 0 AND 1440),
 monthly_minutes integer CHECK(monthly_minutes BETWEEN 0 AND 44640),
 exam_attempts integer CHECK(exam_attempts BETWEEN 0 AND 1000),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CHECK(daily_minutes IS NULL OR monthly_minutes IS NULL OR monthly_minutes >= daily_minutes),
 CHECK(CASE
  WHEN plan_id IS NULL AND draft_plan_id IS NULL THEN profile_key='free'
  WHEN plan_id IS NOT NULL AND draft_plan_id IS NULL THEN plan_id ~ '^[A-Za-z0-9_-]{1,90}$' AND profile_key='plan:'||plan_id
  WHEN plan_id IS NULL AND draft_plan_id IS NOT NULL THEN profile_key='plan:'||draft_plan_id
  ELSE false END),
 UNIQUE(plan_id),
 UNIQUE(draft_plan_id),
 FOREIGN KEY(record_kind,plan_id) REFERENCES records(kind,id) ON DELETE RESTRICT
);
-- No profile is published or seeded with grants; free profile starts closed.
INSERT INTO v2_entitlement_profiles(profile_key,daily_minutes,monthly_minutes,exam_attempts) VALUES('free',0,0,0);
CREATE TABLE v2_feature_rules (
 profile_key text NOT NULL REFERENCES v2_entitlement_profiles(profile_key) ON DELETE CASCADE,
 feature_key text NOT NULL CHECK(feature_key IN ('catalog','lesson_read','practice','lab','projects','exams','certificates','downloads','notes','drafts')),
 enabled boolean NOT NULL DEFAULT false,
 PRIMARY KEY(profile_key,feature_key)
);
INSERT INTO v2_feature_rules(profile_key,feature_key)
SELECT 'free',key FROM unnest(ARRAY['catalog','lesson_read','practice','lab','projects','exams','certificates','downloads','notes','drafts']) AS keys(key);
CREATE TABLE v2_track_rules (
 profile_key text NOT NULL REFERENCES v2_entitlement_profiles(profile_key) ON DELETE CASCADE,
 track_id text NOT NULL CHECK(track_id ~ '^[a-z0-9][a-z0-9_-]{0,79}$'),
 PRIMARY KEY(profile_key,track_id)
);
-- Initial per-user exceptions are restrict-only and cannot grant extra access.
CREATE TABLE v2_user_restrictions (
 uid text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 feature_key text NOT NULL CHECK(feature_key IN ('catalog','lesson_read','practice','lab','projects','exams','certificates','downloads','notes','drafts')),
 denied boolean NOT NULL DEFAULT true CHECK(denied),
 expires_at timestamptz,
 created_by text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 240),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(uid,feature_key),
 CHECK(uid<>created_by)
);
-- Owner-reviewed student enrollment proposals, not active assignments.
CREATE TABLE v2_enrollment_reviews (
 uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 profile_key text NOT NULL REFERENCES v2_entitlement_profiles(profile_key) ON DELETE RESTRICT,
 mode text NOT NULL CHECK(mode IN ('preserve_existing','start_on_activation','free_on_activation')),
 duration_days integer CHECK(duration_days BETWEEN 1 AND 3650),
 preserved_expiry integer CHECK(preserved_expiry>0),
 legacy_plan text NOT NULL,
 legacy_expires integer NOT NULL CHECK(legacy_expires>=0),
 legacy_request text NOT NULL,
 legacy_blocked integer NOT NULL CHECK(legacy_blocked IN (0,1)),
 revision bigint NOT NULL CHECK(revision>=1),
 state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','cancelled')),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 3 AND 240),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CHECK(uid<>actor),
 CHECK(CASE mode
  WHEN 'preserve_existing' THEN profile_key='plan:'||legacy_plan AND duration_days IS NULL AND preserved_expiry IS NOT NULL AND preserved_expiry=legacy_expires
  WHEN 'start_on_activation' THEN profile_key<>'free' AND duration_days IS NOT NULL AND preserved_expiry IS NULL
  WHEN 'free_on_activation' THEN profile_key='free' AND duration_days IS NULL AND preserved_expiry IS NULL
  ELSE false END)
);
CREATE INDEX v2_enrollment_review_state ON v2_enrollment_reviews(state,updated_at);
CREATE TABLE v2_policy_audit (
 event_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 action text NOT NULL CHECK(action IN ('draft_update','publish','restrict','clear_restriction','activate','deactivate','commercial_create','commercial_update','commercial_archive','commercial_restore','enrollment_review','enrollment_cancel')),
 target text NOT NULL CHECK(length(target) BETWEEN 1 AND 130),
 prior_revision bigint NOT NULL CHECK(prior_revision>=0),
 next_revision bigint NOT NULL CHECK(next_revision>prior_revision),
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 240),
 changed_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX v2_policy_audit_target ON v2_policy_audit(target,event_id);
