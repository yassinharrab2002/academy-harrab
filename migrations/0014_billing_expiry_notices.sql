-- Academy paid fixed-term notifications, no change to identity or enrollment.
CREATE TABLE v2_billing_expiry_notices (
 uid text NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 order_id text NOT NULL REFERENCES v2_payment_orders(id) ON DELETE RESTRICT,
 expires_at bigint NOT NULL CHECK(expires_at>0),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(uid,order_id,expires_at)
);
