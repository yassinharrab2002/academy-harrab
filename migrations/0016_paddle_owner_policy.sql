-- Separate owner revision for Paddle gates; changing checkout does not change published plan digest.
ALTER TABLE v2_payment_policy DROP CONSTRAINT v2_payment_policy_paddle_enabled_check;
ALTER TABLE v2_payment_policy DROP CONSTRAINT v2_payment_policy_paddle_automatic_fulfillment_check;
ALTER TABLE v2_payment_policy ADD COLUMN paddle_policy_revision bigint NOT NULL DEFAULT 0 CHECK(paddle_policy_revision>=0);
ALTER TABLE v2_payment_policy ADD CHECK(NOT paddle_enabled OR paddle_automatic_fulfillment);
ALTER TABLE v2_payment_policy ADD CHECK(environment='live' OR (NOT paddle_enabled AND NOT paddle_automatic_fulfillment));
CREATE TABLE v2_paddle_owner_policy_audit(
 revision bigint PRIMARY KEY CHECK(revision>0),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 checkout_enabled boolean NOT NULL,fulfillment_enabled boolean NOT NULL,
 catalog_digest text CHECK(catalog_digest ~ '^[a-f0-9]{64}$'),
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 3 AND 240),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TRIGGER v2_paddle_owner_policy_audit_immutable BEFORE UPDATE OR DELETE ON v2_paddle_owner_policy_audit FOR EACH ROW EXECUTE FUNCTION v2_payment_immutable();

CREATE FUNCTION v2_guard_paddle_owner_policy() RETURNS trigger LANGUAGE plpgsql AS $$
 BEGIN
 IF NEW.paddle_policy_revision<>OLD.paddle_policy_revision+1 OR NOT EXISTS(SELECT 1 FROM v2_paddle_owner_policy_audit a WHERE a.revision=NEW.paddle_policy_revision AND a.checkout_enabled=NEW.paddle_enabled AND a.fulfillment_enabled=NEW.paddle_automatic_fulfillment) THEN
  RAISE EXCEPTION 'Academy Paddle owner audit required' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
 END $$;
CREATE TRIGGER v2_guard_paddle_owner_policy BEFORE UPDATE OF paddle_enabled,paddle_automatic_fulfillment,paddle_policy_revision ON v2_payment_policy FOR EACH ROW EXECUTE FUNCTION v2_guard_paddle_owner_policy();
