-- Catalog synchronization records metadata digests only; no student data or credentials are sent.
CREATE TABLE v2_paddle_catalog_sync_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 digest text NOT NULL CHECK(digest ~ '^[a-f0-9]{64}$'),
 release_id text NOT NULL REFERENCES v2_release_candidates(id) ON DELETE RESTRICT,
 runtime_revision bigint NOT NULL CHECK(runtime_revision>=1),
 policy_revision bigint NOT NULL CHECK(policy_revision>=0),
 plan_count integer NOT NULL CHECK(plan_count BETWEEN 0 AND 100),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','review')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
