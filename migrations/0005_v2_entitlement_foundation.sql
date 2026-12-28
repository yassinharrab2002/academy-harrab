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
 state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','cancelled','applied')),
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
-- Draft curriculum hierarchy; legacy encrypted curriculum and lesson records are untouched.
CREATE TABLE v2_curriculum_nodes (
 id text PRIMARY KEY CHECK(id ~ '^node-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'),
 kind text NOT NULL CHECK(kind IN ('course','track','unit','lesson')),
 parent_id text,
 parent_kind text GENERATED ALWAYS AS (CASE kind WHEN 'track' THEN 'course' WHEN 'unit' THEN 'track' WHEN 'lesson' THEN 'unit' ELSE NULL::text END) STORED,
 position integer NOT NULL CHECK(position BETWEEN 0 AND 1000000),
 source_lesson_id text UNIQUE,
 title_ar text NOT NULL CHECK(length(title_ar)<=100),
 title_en text NOT NULL CHECK(length(title_en)<=100),
 summary_ar text NOT NULL CHECK(length(summary_ar)<=500),
 summary_en text NOT NULL CHECK(length(summary_en)<=500),
 body_ar text NOT NULL CHECK(length(body_ar)<=12000),
 body_en text NOT NULL CHECK(length(body_en)<=12000),
 example_code text NOT NULL CHECK(length(example_code)<=8000),
 exercise_ar text NOT NULL CHECK(length(exercise_ar)<=3000),
 exercise_en text NOT NULL CHECK(length(exercise_en)<=3000),
 archived boolean NOT NULL DEFAULT false,
 revision bigint NOT NULL CHECK(revision>=1),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CHECK(length(btrim(title_ar))+length(btrim(title_en))>0),
 CHECK((kind='course' AND parent_id IS NULL) OR (kind<>'course' AND parent_id IS NOT NULL AND parent_id<>id)),
 CHECK(source_lesson_id IS NULL OR (kind='lesson' AND length(source_lesson_id) BETWEEN 1 AND 90)),
 CHECK(kind='lesson' OR (source_lesson_id IS NULL AND body_ar='' AND body_en='' AND example_code='' AND exercise_ar='' AND exercise_en='')),
 UNIQUE(id,kind),
 FOREIGN KEY(parent_id,parent_kind) REFERENCES v2_curriculum_nodes(id,kind) ON DELETE RESTRICT
);
CREATE INDEX v2_curriculum_parent_order ON v2_curriculum_nodes(parent_id,archived,position,id);
CREATE TABLE v2_curriculum_versions (
 node_id text NOT NULL REFERENCES v2_curriculum_nodes(id) ON DELETE RESTRICT,
 revision bigint NOT NULL CHECK(revision>=1),
 snapshot jsonb NOT NULL CHECK(jsonb_typeof(snapshot)='object'),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 saved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(node_id,revision)
);
-- One-time source-preserving import into an empty V2 hierarchy.
CREATE TABLE v2_curriculum_import (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 digest text NOT NULL CHECK(digest ~ '^[a-f0-9]{64}$'),
 source_digest text NOT NULL CHECK(source_digest ~ '^[a-f0-9]{64}$'),
 counts jsonb NOT NULL CHECK(jsonb_typeof(counts)='object'),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE v2_curriculum_import_links (
 node_id text PRIMARY KEY REFERENCES v2_curriculum_nodes(id) ON DELETE RESTRICT,
 source_kind text NOT NULL CHECK(source_kind IN ('course','track','unit','lesson')),
 source_key text NOT NULL CHECK(length(source_key) BETWEEN 1 AND 90),
 UNIQUE(source_kind,source_key)
);
-- Platform policy remains a draft; no change to legacy registration or authentication.
CREATE TABLE v2_platform_settings (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 revision bigint NOT NULL DEFAULT 0 CHECK(revision>=0),
 registration text NOT NULL DEFAULT 'closed' CHECK(registration IN ('closed','open')),
 availability text NOT NULL DEFAULT 'maintenance' CHECK(availability IN ('maintenance','available')),
 catalog text NOT NULL DEFAULT 'hidden' CHECK(catalog IN ('hidden','visible')),
 default_locale text NOT NULL DEFAULT 'ar' CHECK(default_locale IN ('ar','en')),
 notice_ar text NOT NULL DEFAULT '' CHECK(length(notice_ar)<=500),
 notice_en text NOT NULL DEFAULT '' CHECK(length(notice_en)<=500),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
INSERT INTO v2_platform_settings(singleton) VALUES(true);
CREATE TABLE v2_platform_settings_versions (
 revision bigint PRIMARY KEY CHECK(revision>=1),
 snapshot jsonb NOT NULL CHECK(jsonb_typeof(snapshot)='object'),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 saved_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
-- Immutable preparation snapshots; never an activation authority.
CREATE TABLE v2_release_candidates (
 id text PRIMARY KEY CHECK(id ~ '^release-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'),
 digest text NOT NULL UNIQUE CHECK(digest ~ '^[a-f0-9]{64}$'),
 snapshot jsonb NOT NULL CHECK(jsonb_typeof(snapshot)='object'),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
-- A prepared release is immutable, including through accidental ad-hoc app writes.
CREATE FUNCTION v2_reject_release_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Prepared Academy release is immutable';
END;
$$;
CREATE TRIGGER v2_release_immutable BEFORE UPDATE OR DELETE ON v2_release_candidates
FOR EACH ROW EXECUTE FUNCTION v2_reject_release_mutation();
-- A runtime pointer is separate from a prepared candidate. No activation writer is installed yet.
CREATE TABLE v2_active_runtime (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 release_id text NOT NULL REFERENCES v2_release_candidates(id) ON DELETE RESTRICT,
 config_revision bigint NOT NULL CHECK(config_revision>=1),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 activated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
-- Explicit future native/free assignments: never inferred from draft enrollment proposals.
CREATE TABLE v2_student_assignments (
 uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 release_id text NOT NULL REFERENCES v2_release_candidates(id) ON DELETE RESTRICT,
 profile_key text NOT NULL REFERENCES v2_entitlement_profiles(profile_key) ON DELETE RESTRICT,
 mode text NOT NULL CHECK(mode IN ('native','free')),
 expires_at bigint NOT NULL CHECK(expires_at>=0),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 CHECK(uid<>actor),
 CHECK((mode='free' AND profile_key='free' AND expires_at=0) OR (mode='native' AND profile_key<>'free' AND expires_at>0))
);
-- One shared current lease per account, bound to release, policy and local day.
CREATE TABLE v2_study_leases (
 uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 release_id text NOT NULL REFERENCES v2_release_candidates(id) ON DELETE RESTRICT,
 config_revision bigint NOT NULL CHECK(config_revision>=1),
 profile_key text NOT NULL REFERENCES v2_entitlement_profiles(profile_key) ON DELETE RESTRICT,
 profile_revision bigint NOT NULL CHECK(profile_revision>=1),
 local_day text NOT NULL CHECK(local_day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
 issued_at bigint NOT NULL CHECK(issued_at>0),
 until_at bigint NOT NULL,
 allocated_seconds integer NOT NULL CHECK(allocated_seconds BETWEEN 1 AND 15),
 CHECK(until_at=issued_at+allocated_seconds)
);
-- One current server-owned challenge per account and unit. Existing attempts remain authoritative.
CREATE TABLE v2_assessment_challenges (
 uid text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 unit integer NOT NULL CHECK(unit BETWEEN 0 AND 499),
 token_hash text NOT NULL UNIQUE CHECK(token_hash ~ '^[a-f0-9]{64}$'),
 bank_digest text NOT NULL CHECK(bank_digest ~ '^[a-f0-9]{64}$'),
 attempt integer NOT NULL CHECK(attempt BETWEEN 1 AND 1000000),
 issued_at bigint NOT NULL CHECK(issued_at>0),
 expires_at bigint NOT NULL CHECK(expires_at=issued_at+1800),
 state text NOT NULL CHECK(state IN ('open','settled')),
 submission_digest text CHECK(submission_digest ~ '^[a-f0-9]{64}$'),
 result jsonb CHECK(jsonb_typeof(result)='object'),
 PRIMARY KEY(uid,unit),
 CHECK((state='open' AND result IS NULL AND submission_digest IS NULL) OR (state='settled' AND result IS NOT NULL AND submission_digest IS NOT NULL))
);
CREATE TABLE v2_policy_audit (
 event_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 action text NOT NULL CHECK(action IN ('draft_update','publish','restrict','clear_restriction','activate','deactivate','commercial_create','commercial_update','commercial_archive','commercial_restore','enrollment_review','enrollment_cancel','curriculum_create','curriculum_update','curriculum_archive','curriculum_restore','platform_settings_draft','release_prepare','curriculum_import','subscription_request','subscription_cancel','subscription_approve','subscription_decline','student_block')),
 target text NOT NULL CHECK(length(target) BETWEEN 1 AND 130),
 prior_revision bigint NOT NULL CHECK(prior_revision>=0),
 next_revision bigint NOT NULL CHECK(next_revision>prior_revision),
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 240),
 changed_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX v2_policy_audit_target ON v2_policy_audit(target,event_id);
-- A request is an explicit manual enrollment request, never a payment or automatic grant.
CREATE TABLE v2_subscription_requests (
 uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 release_id text NOT NULL REFERENCES v2_release_candidates(id) ON DELETE RESTRICT,
 plan_id text NOT NULL REFERENCES v2_plan_drafts(id) ON DELETE RESTRICT,
 revision bigint NOT NULL CHECK(revision>=1),
 state text NOT NULL CHECK(state IN ('pending','approved','declined','cancelled')),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 reason text NOT NULL DEFAULT '' CHECK(length(reason)<=240)
);
CREATE INDEX v2_subscription_pending ON v2_subscription_requests(state,updated_at);
-- Freeze legacy policy/content and legacy commercial fields under the active runtime.
-- Shared row locks also serialize in-flight legacy mutations with activation.
CREATE FUNCTION v2_guard_legacy_records() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE active boolean;
BEGIN
 IF (TG_OP<>'INSERT' AND OLD.kind IN ('plan','lesson','track','unit','settings','project','exam','owner'))
 OR (TG_OP<>'DELETE' AND NEW.kind IN ('plan','lesson','track','unit','settings','project','exam','owner')) THEN
  SELECT enabled INTO active FROM v2_access_config WHERE singleton FOR SHARE;
  IF active IS DISTINCT FROM false THEN RAISE EXCEPTION 'Legacy policy is frozen during Academy 2.0' USING ERRCODE='55000'; END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END;
$$;
CREATE TRIGGER v2_frozen_records BEFORE INSERT OR UPDATE OR DELETE ON records FOR EACH ROW EXECUTE FUNCTION v2_guard_legacy_records();
CREATE FUNCTION v2_guard_legacy_membership() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE active boolean;
BEGIN
 IF NEW.plan IS DISTINCT FROM OLD.plan OR NEW.expires IS DISTINCT FROM OLD.expires OR NEW.request IS DISTINCT FROM OLD.request OR NEW.bonus IS DISTINCT FROM OLD.bonus THEN
  SELECT enabled INTO active FROM v2_access_config WHERE singleton FOR SHARE;
  IF active IS DISTINCT FROM false THEN RAISE EXCEPTION 'Legacy membership is frozen during Academy 2.0' USING ERRCODE='55000'; END IF;
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER v2_frozen_membership BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION v2_guard_legacy_membership();
