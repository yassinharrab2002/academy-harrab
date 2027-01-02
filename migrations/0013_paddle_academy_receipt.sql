-- Paddle is a merchant of record. The listed plan amount is immutable, but
-- its final jurisdiction-specific tax is determined by Paddle at checkout.
ALTER TABLE v2_payment_policy ADD COLUMN paddle_enabled boolean NOT NULL DEFAULT false CHECK(NOT paddle_enabled);
ALTER TABLE v2_payment_policy ADD COLUMN paddle_automatic_fulfillment boolean NOT NULL DEFAULT false CHECK(NOT paddle_automatic_fulfillment);
ALTER TABLE v2_payment_orders DROP CONSTRAINT v2_payment_orders_method_check;
ALTER TABLE v2_payment_orders ADD CHECK(method IN ('paypal','bank_transfer','paddle'));
ALTER TABLE v2_payment_orders ADD COLUMN paddle_binding_revision text CHECK(paddle_binding_revision ~ '^[a-f0-9]{64}$');
ALTER TABLE v2_payment_orders ADD CHECK((method='paddle')=(paddle_binding_revision IS NOT NULL));
ALTER TABLE v2_payment_orders ADD CHECK(method<>'paddle' OR (currency IN ('USD','EUR') AND tax_rate_basis_points=0 AND tax_minor=0 AND base_minor=plan_amount_minor AND amount_minor=plan_amount_minor));
ALTER TABLE v2_payment_receipts DROP CONSTRAINT v2_payment_receipts_method_check;
ALTER TABLE v2_payment_receipts ADD CHECK(method IN ('paypal','bank_transfer','paddle'));
ALTER TABLE v2_payment_receipts ADD COLUMN provider_subtotal_minor bigint CHECK(provider_subtotal_minor>=0);
ALTER TABLE v2_payment_receipts ADD COLUMN provider_tax_minor bigint CHECK(provider_tax_minor>=0);
ALTER TABLE v2_payment_receipts ADD COLUMN provider_invoice_number text CHECK(provider_invoice_number ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$');
ALTER TABLE v2_payment_receipts ADD CHECK((method='paddle' AND provider_subtotal_minor IS NOT NULL AND provider_tax_minor IS NOT NULL AND provider_invoice_number IS NOT NULL AND provider_subtotal_minor+provider_tax_minor=amount_minor)
 OR(method<>'paddle' AND provider_subtotal_minor IS NULL AND provider_tax_minor IS NULL AND provider_invoice_number IS NULL));
-- Replace only the seven-column FK that equated actual paid gross with local
-- estimated tax. Retain all other receipt and entitlement provenance FKs.
DO $$
DECLARE old_name text;
BEGIN
 SELECT conname INTO STRICT old_name FROM pg_constraint
 WHERE conrelid='v2_payment_receipts'::regclass AND confrelid='v2_payment_orders'::regclass AND contype='f' AND cardinality(conkey)=7;
 EXECUTE format('ALTER TABLE v2_payment_receipts DROP CONSTRAINT %I',old_name);
END $$;
ALTER TABLE v2_payment_orders ADD UNIQUE(id,product,method,environment,currency,quote_digest);
ALTER TABLE v2_payment_receipts ADD FOREIGN KEY(order_id,product,method,environment,currency,quote_digest)
 REFERENCES v2_payment_orders(id,product,method,environment,currency,quote_digest) ON DELETE RESTRICT;
CREATE FUNCTION v2_payment_receipt_terms() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE q v2_payment_orders%ROWTYPE;
BEGIN
 SELECT * INTO STRICT q FROM v2_payment_orders WHERE id=NEW.order_id;
 IF NEW.method='paddle' THEN
  IF (q.tax_inclusive AND NEW.amount_minor<>q.plan_amount_minor) OR (NOT q.tax_inclusive AND NEW.provider_subtotal_minor<>q.plan_amount_minor) THEN
   RAISE EXCEPTION 'Paddle listed price mismatch' USING ERRCODE='23514';
  END IF;
 ELSIF NEW.amount_minor<>q.amount_minor THEN
  RAISE EXCEPTION 'Legacy payment amount mismatch' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER v2_payment_receipt_terms BEFORE INSERT ON v2_payment_receipts FOR EACH ROW EXECUTE FUNCTION v2_payment_receipt_terms();
