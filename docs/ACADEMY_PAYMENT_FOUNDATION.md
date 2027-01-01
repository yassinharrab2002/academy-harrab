# Academy payment foundation (disabled)
This candidate does **not** enable checkout, call a payment provider, authorize a charge, change a customer's storage plan, or alter the deployed Academy. It adds Academy-local durable commerce state and a trusted internal settlement contract. The Academy database remains independent from Harrab Cloud.

## Existing access and owner control
The published Academy release remains the authoritative plan catalogue and entitlement policy. A logged-in student first creates the existing revisioned pending enrollment request. An owner with step-up authentication can still award a complimentary manual enrollment without a linked payment order; this is explicitly audited as a manual owner grant, not a receipt. Once a payment quote exists for that request, neither manual approval nor cancellation/decline bypasses its financial lifecycle. Reconciliation is required before closing an ambiguous or paid order. Free learning profiles are unchanged. The existing runtime policy remains the learning-access authority.

## Immutable quote
A future authenticated Academy checkout controller must derive the student ID from the verified Academy session and call `prepareAcademyPaymentOrder(db, uid, {requestRevision,method})`. It must not take an amount, currency, duration, product or identity from a browser. There is one quote per exact student/request revision. The quote includes these fields in this **canonical ordered array**, serialized with JSON and SHA-256 for `quoteDigest`:

```
id, product, uid, requestRevision, releaseId, planId, planRevision,
planAmountMinor, baseMinor, taxMinor, amountMinor, taxInclusive,
taxRateBasisPoints, currency, durationDays, method, environment
```

`product` is exactly `academy-membership-v1`. `planAmountMinor` is the published listed price. `baseMinor+taxMinor=amountMinor` (gross charged amount). For inclusive pricing the listed price equals gross, for exclusive it equals net. Basis points are exact integer rates. Only USD/EUR are currently supported for Academy PayPal quotes; MAD/SAR can use eligible bank transfer. There is no inferred currency conversion. The central broker must independently validate the tax mode/rate and all exact amounts against its owner-authorized pricing settings before accepting a checkout. If the broker's effective tax terms conflict, checkout must stop before provider contact.

## Broker boundary
Use a separately authenticated, product-scoped internal service relationship. Do not share Academy or Cloud user cookies, databases, customer/storage IDs or provider secrets with the browser. Do not call the existing Cloud subscription endpoints, which activate storage. Reuse provider credentials/adapters only in the controlled payment broker, preserving environment separation. A quote must be correlated to exactly one approved provider order, and provider idempotency must use that quote identity. Clients get only the permitted approval URL or bank instructions; callback/redirect page never proves payment.

The trusted settlement verifier must independently verify final payment capture or owner-approved verified bank transfer and return exactly:
```
{ product, orderId, uid, quoteDigest, method, environment, amountMinor,
  currency, brokerReceiptId, providerTransactionId }
```

`academyPaymentSettlementAdapter(db, verifySettlement)` records the verified receipt only after exact quote validation; never supply a function that trusts the caller's raw JSON. A broker receipt and provider transaction cannot be reused for another Academy order. Receipt and fulfillment evidence are append-only. The system records verified receipt even if fulfillment fails due to stale plan/release, blocked student, pending request mismatch, unavailable policy or sandbox environment. This is a reconciliation state, not reason for a second payment.

On exact, verified live capture with enabled live/automatic policy, the adapter grants the original student's entitlement in one transaction, with locked request/order, matched published plan revision and existing renewal preservation; immutable fulfillment row and conditional request revision update prevent duplicate duration. The actor is null with `payment_order_id` identifying authentic broker provenance rather than impersonating an owner. A replay returns the same expiration. Sandbox receipts never grant live entitlement. Later owner release transitions preserve immutable commercial history even when the current assignment is reattributed to the owner who changes release.

## Remaining before activation
The new local policy is disabled and sandbox by default. Production activation requires tested private authenticated broker deployment, controlled key distribution, matching owner-authorized tax/environment configuration, and isolated PostgreSQL/HTTP acceptance. Do not enable by directly editing production database flags. The owner must explicitly approve the tested release and payment settings. Existing invoices/storage orders remain isolated.

## Checks
Run `npm run check`, `npm run test:v2` and isolated Postgres acceptance against an independent Academy database, not production. The unit fixture uses a synthetic verified broker and transactional in-memory adapter: no PayPal account, no real bank or customer data, no network or charge. Tests exercise exact pricing/tax, stale identity/price/currency/environment/receipt rejection, one entitlement extension and immutable receipt retention with blocked fulfillment. PostgreSQL concurrency/constraints and broker transport require separate integration acceptance.

## Implemented interface and transport
- Public bilingual plans: `/pricing` (only published/active owner plans, gross price if approved live checkout enabled).
- Signed-in student account: `/account` proposes PayPal (where supported) or bank transfer for the pending request. `POST /api/v2/payments` handles options, start, confirmation, status, cancellation, invoice metadata, refund status. `POST /api/v2/payments/proof` accepts bounded authenticated PDF/JPG/PNG proof only. The route applies current session identity, same-origin JSON guard, exact input schema and separate size/concurrency limits. A signed-in student can view a locally rendered invoice at `/account/payment-invoice?orderId=academy-...`; the broker supplies verified amount and invoice metadata, never arbitrary external links.
- Owner controls: `/admin/v2/payments` and `/api/admin/v2/payments` require actual Academy owner identity, with fresh password/MFA for revisioned policy changes and immutable audit; enabled live requires automatic verified fulfillment. The page shows local receipt/refund/review inventory. The authorized central payment administration handles bank review/provider refunds, not the student client.
- Configure the **server process only** with `ACADEMY_COMMERCE_BROKER_ORIGIN` (owner-approved private HTTPS origin, no path/query/userinfo) and `ACADEMY_COMMERCE_BROKER_KEY` (matching dedicated broker secret, minimum 32 characters). Do not commit or display the secret. TLS certificate validation remains enabled. The fixed endpoint is `POST /api/internal/academy-commerce`, not public Internet ingress.
- Request JSON is the exact quote and action, with broker UUID, bank account ID and proof only when relevant. Send `X-Harrab-Commerce-Timestamp` (Unix seconds), `X-Harrab-Commerce-Nonce` UUID and `X-Harrab-Commerce-Signature`: lowercase hex HMAC-SHA256 over `academy-commerce-v1\\n<timestamp>\\n<nonce>\\n<sha256(raw UTF8 JSON)>`. The response must carry the same nonce, fresh timestamp, valid HMAC and matching quote digest. No redirects, cookies, arbitrary URLs, or user-provided receiver address.
- Durable local broker mapping is exact and immutable. The broker may sign a null UUID cancellation only if no central order ever existed and none is bound locally, releasing exactly that request. For a bound UUID, cancellation must return the same UUID and verified cancelled state. Signed receipt and grant acknowledgement are idempotent. A lease-based scheduler checks at most three due orders per minute with backoff; it only calls status/refund-status/ack, never start, capture, confirm, proof submission or cancel. It does no work while disabled.
- Signed cumulative refund reports persist immutable exact minor-unit events. Partial refund changes no access. A full refund blocks future fulfillment. Existing access is restored to the saved prior assignment only if the exact current order, release, profile and expiry still match and prior grant was not refunded; otherwise an immutable owner-review outcome preserves unrelated or later access. No refund action is initiated by Academy.

## Integrated acceptance requirement
Run existing disposable Academy PostgreSQL fixture plus new synthetic transport regressions, then a private isolated broker-to-Academy contract acceptance (not production). Verify cancellation, bank proof data minimization/retention, provider reconciliation and invoice/refund behavior with test-only identities and no actual money. Deployment or enabling live payments does not follow automatically from unit tests.
