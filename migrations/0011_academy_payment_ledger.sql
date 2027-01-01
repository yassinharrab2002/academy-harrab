-- Academy-only, additive payment ledger. No provider credentials or live calls.
CREATE TABLE v2_payment_policy (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 enabled boolean NOT NULL DEFAULT false,
 automatic_fulfillment boolean NOT NULL DEFAULT false,
 tax_rate_basis_points integer NOT NULL DEFAULT 0 CHECK(tax_rate_basis_points BETWEEN 0 AND 10000),
 tax_inclusive boolean NOT NULL DEFAULT true,
 revision bigint NOT NULL DEFAULT 0 CHECK(revision>=0),
 environment text NOT NULL DEFAULT 'sandbox' CHECK(environment IN ('sandbox','live')),
 CHECK(NOT automatic_fulfillment OR (enabled AND environment='live'))
);
INSERT INTO v2_payment_policy(singleton) VALUES(true);
CREATE TABLE v2_payment_policy_audit (
 revision bigint PRIMARY KEY CHECK(revision>0),
 actor text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 enabled boolean NOT NULL, automatic_fulfillment boolean NOT NULL,
 environment text NOT NULL CHECK(environment IN ('sandbox','live')),
 tax_rate_basis_points integer NOT NULL CHECK(tax_rate_basis_points BETWEEN 0 AND 10000), tax_inclusive boolean NOT NULL,
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 3 AND 240),
 changed_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE v2_payment_orders (
 id text PRIMARY KEY CHECK(id ~ '^academy-[a-f0-9-]{36}$'),
 product text NOT NULL CHECK(product='academy-membership-v1'),
 uid text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 request_revision bigint NOT NULL CHECK(request_revision>=1),
 release_id text NOT NULL REFERENCES v2_release_candidates(id) ON DELETE RESTRICT,
 plan_id text NOT NULL REFERENCES v2_plan_drafts(id) ON DELETE RESTRICT,
 plan_revision bigint NOT NULL CHECK(plan_revision>=1),
 plan_amount_minor bigint NOT NULL CHECK(plan_amount_minor BETWEEN 1 AND 1000000000),
 base_minor bigint NOT NULL CHECK(base_minor BETWEEN 1 AND 1000000000),
 tax_minor bigint NOT NULL CHECK(tax_minor BETWEEN 0 AND 1000000000),
 amount_minor bigint NOT NULL CHECK(amount_minor BETWEEN 1 AND 2000000000),
 tax_inclusive boolean NOT NULL,
 tax_rate_basis_points integer NOT NULL CHECK(tax_rate_basis_points BETWEEN 0 AND 10000),
 currency text NOT NULL CHECK(currency IN ('MAD','USD','EUR','SAR')),
 duration_days integer NOT NULL CHECK(duration_days BETWEEN 1 AND 3650),
 method text NOT NULL CHECK(method IN ('paypal','bank_transfer')),
 environment text NOT NULL CHECK(environment IN ('sandbox','live')),
 quote_digest text NOT NULL UNIQUE CHECK(quote_digest ~ '^[a-f0-9]{64}$'),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(uid,request_revision),
 UNIQUE(id,uid),
 UNIQUE(id,uid,request_revision),
 UNIQUE(id,product,method,environment,amount_minor,currency,quote_digest),
 CHECK(method<>'paypal' OR currency IN ('USD','EUR')),
 CHECK(base_minor+tax_minor=amount_minor),
 CHECK(CASE WHEN tax_inclusive THEN plan_amount_minor=amount_minor ELSE plan_amount_minor=base_minor END)
);
CREATE TABLE v2_payment_broker_links (
 order_id text PRIMARY KEY REFERENCES v2_payment_orders(id) ON DELETE RESTRICT,
 broker_order_id uuid NOT NULL UNIQUE,
 linked_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(order_id,broker_order_id)
);
CREATE TABLE v2_payment_reconcile_queue (
 order_id text PRIMARY KEY REFERENCES v2_payment_broker_links(order_id) ON DELETE RESTRICT,
 next_check_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 lease_token uuid,
 lease_until timestamptz,
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts>=0),
 CHECK((lease_token IS NULL)=(lease_until IS NULL))
);
CREATE INDEX v2_payment_reconcile_due ON v2_payment_reconcile_queue(next_check_at);
CREATE TABLE v2_payment_closures (
 order_id text PRIMARY KEY REFERENCES v2_payment_orders(id) ON DELETE RESTRICT,
 broker_order_id uuid,
 state text NOT NULL CHECK(state='cancelled'),
 closed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY(order_id,broker_order_id) REFERENCES v2_payment_broker_links(order_id,broker_order_id) ON DELETE RESTRICT
);
CREATE TABLE v2_payment_receipts (
 order_id text PRIMARY KEY REFERENCES v2_payment_orders(id) ON DELETE RESTRICT,
 product text NOT NULL CHECK(product='academy-membership-v1'),
 broker_receipt_id text NOT NULL CHECK(length(broker_receipt_id) BETWEEN 1 AND 128),
 provider_transaction_id text NOT NULL CHECK(length(provider_transaction_id) BETWEEN 1 AND 128),
 method text NOT NULL CHECK(method IN ('paypal','bank_transfer')),
 environment text NOT NULL CHECK(environment IN ('sandbox','live')),
 amount_minor bigint NOT NULL CHECK(amount_minor BETWEEN 1 AND 2000000000),
 currency text NOT NULL CHECK(currency IN ('MAD','USD','EUR','SAR')),
 quote_digest text NOT NULL CHECK(quote_digest ~ '^[a-f0-9]{64}$'),
 received_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(broker_receipt_id),
 UNIQUE(method,environment,provider_transaction_id),
 FOREIGN KEY(order_id,product,method,environment,amount_minor,currency,quote_digest)
 REFERENCES v2_payment_orders(id,product,method,environment,amount_minor,currency,quote_digest) ON DELETE RESTRICT
);
CREATE TABLE v2_payment_fulfillments (
 order_id text PRIMARY KEY REFERENCES v2_payment_receipts(order_id) ON DELETE RESTRICT,
 uid text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 request_revision bigint NOT NULL CHECK(request_revision>=1),
 resulting_expiry bigint NOT NULL CHECK(resulting_expiry>0),
 prior_assignment jsonb CHECK(prior_assignment IS NULL OR jsonb_typeof(prior_assignment)='object'),
 fulfilled_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(uid,request_revision),
 UNIQUE(order_id,uid),
 FOREIGN KEY(order_id,uid,request_revision) REFERENCES v2_payment_orders(id,uid,request_revision) ON DELETE RESTRICT
);
CREATE TABLE v2_payment_refunds (
 order_id text NOT NULL REFERENCES v2_payment_orders(id) ON DELETE RESTRICT,
 completed_minor bigint NOT NULL CHECK(completed_minor BETWEEN 1 AND 2000000000),
 "full" boolean NOT NULL,
 reference text CHECK(length(reference) BETWEEN 1 AND 128),
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(order_id,completed_minor)
);
CREATE TABLE v2_payment_refund_resolutions (
 order_id text PRIMARY KEY REFERENCES v2_payment_orders(id) ON DELETE RESTRICT,
 completed_minor bigint NOT NULL,
 outcome text NOT NULL CHECK(outcome IN ('restored_prior','removed_refunded_assignment','no_fulfillment','owner_review')),
 resolved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY(order_id,completed_minor) REFERENCES v2_payment_refunds(order_id,completed_minor) ON DELETE RESTRICT
);
-- Provenance: owner assignments keep the existing actor; broker grants do not
-- impersonate an owner or student and must reference the exact student's order.
ALTER TABLE v2_student_assignments ALTER COLUMN actor DROP NOT NULL;
ALTER TABLE v2_student_assignments ADD COLUMN payment_order_id text;
ALTER TABLE v2_student_assignments ADD CONSTRAINT v2_assignment_provenance
 CHECK((actor IS NOT NULL AND payment_order_id IS NULL) OR (actor IS NULL AND payment_order_id IS NOT NULL));
ALTER TABLE v2_student_assignments ADD CONSTRAINT v2_assignment_payment_student
 FOREIGN KEY(payment_order_id,uid) REFERENCES v2_payment_fulfillments(order_id,uid) ON DELETE RESTRICT;
ALTER TABLE v2_subscription_requests ALTER COLUMN actor DROP NOT NULL;
ALTER TABLE v2_subscription_requests ADD COLUMN payment_order_id text;
ALTER TABLE v2_subscription_requests ADD CONSTRAINT v2_request_provenance
 CHECK((actor IS NOT NULL AND payment_order_id IS NULL) OR (actor IS NULL AND payment_order_id IS NOT NULL AND state='approved'));
ALTER TABLE v2_subscription_requests ADD CONSTRAINT v2_request_payment_student
 FOREIGN KEY(payment_order_id,uid) REFERENCES v2_payment_fulfillments(order_id,uid) ON DELETE RESTRICT;

-- Ledger evidence is append-only. Future cancellation/refund is a separate event,
-- not an overwrite or a fabricated receipt.
CREATE FUNCTION v2_payment_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Academy payment evidence is immutable' USING ERRCODE='55000';
END;
$$;
CREATE TRIGGER v2_payment_policy_audit_immutable BEFORE UPDATE OR DELETE ON v2_payment_policy_audit FOR EACH ROW EXECUTE FUNCTION v2_payment_immutable();
CREATE TRIGGER v2_payment_link_immutable BEFORE UPDATE OR DELETE ON v2_payment_broker_links FOR EACH ROW EXECUTE FUNCTION v2_payment_immutable();
CREATE TRIGGER v2_payment_closure_immutable BEFORE UPDATE OR DELETE ON v2_payment_closures FOR EACH ROW EXECUTE FUNCTION v2_payment_immutable();
CREATE TRIGGER v2_payment_refund_immutable BEFORE UPDATE OR DELETE ON v2_payment_refunds FOR EACH ROW EXECUTE FUNCTION v2_payment_immutable();
CREATE TRIGGER v2_payment_refund_resolution_immutable BEFORE UPDATE OR DELETE ON v2_payment_refund_resolutions FOR EACH ROW EXECUTE FUNCTION v2_payment_immutable();
CREATE TRIGGER v2_payment_order_immutable BEFORE UPDATE OR DELETE ON v2_payment_orders FOR EACH ROW EXECUTE FUNCTION v2_payment_immutable();
CREATE TRIGGER v2_payment_receipt_immutable BEFORE UPDATE OR DELETE ON v2_payment_receipts FOR EACH ROW EXECUTE FUNCTION v2_payment_immutable();
CREATE TRIGGER v2_payment_fulfillment_immutable BEFORE UPDATE OR DELETE ON v2_payment_fulfillments FOR EACH ROW EXECUTE FUNCTION v2_payment_immutable();
