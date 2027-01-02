-- Preferences do not authorize a provider, payment, or entitlement.
CREATE TABLE v2_billing_preferences(
 uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 preferred_provider text NOT NULL CHECK(preferred_provider IN ('ask','paypal','paddle','bank_transfer')),
 revision bigint NOT NULL CHECK(revision>=1),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
