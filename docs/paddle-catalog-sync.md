# Academy Paddle catalog (draft only)
Academy keeps its own DB and identities. A verified owner may synchronize active published paid USD/EUR membership plan metadata through the existing dedicated private TLS and HMAC broker, after existing password and MFA step-up. The payload is bounded, strict and canonical; includes release/revisions, named fixed-term plans, integer listed price, currency and tax inclusion. No student, password, payment credential, content or access policy is included. The signed central reply confirms exact digest and count. The local synchronization audit has pending/confirmed/review states; an uncertain network outcome can be safely retried with fresh authorization; duplicate identical publication is idempotent centrally. Stale/conflicting snapshots are rejected, all customer payment gates unchanged. Central admin manages Paddle catalog bindings, no live order or entitlement through this action.
## Dormant Paddle receipt protocol
Paddle quotes use exact published listed plan amount and matching catalog binding digest; taxes are calculated by Paddle, not added locally. The same immutable order and entitlement provenance is reused, but Paddle receipts store the actual gross, subtotal, tax and official invoice reference, with independent checks for inclusive/exclusive price basis. Legacy PayPal and transfer receipts still match their original exact quote amounts. The new Academy policy gates are hard-disabled; no customer route starts Paddle checkout and the legacy refund action refuses Paddle evidence until a separate provider refund adapter is completed. The verifier is server-side only and must come from authenticated broker response.

The dedicated authenticated private broker actions `paddle_prepare`, `paddle_status` and `paddle_ack` never enter the legacy PayPal/bank quote path. They require exact canonical quote and binding digest; acknowledged verified settlement is returned without provider payment credentials. The internal local checkout adapter is not yet mounted to a customer route and does not open a payment link.

A separate signed `paddle_start` action returns only a single-use fragment ticket on the dedicated `checkout.harrab-cloud.space` origin. The Academy broker validates exact environment-specific path and fragment format and never accepts a caller-supplied host. The adapter remains gated off and not yet mounted on the student payment route.

The authenticated existing payment endpoint now dispatches explicit Paddle actions and the account page shows the card method only when the separate local gate is enabled. Results display listed versus verified paid amount and provider invoice reference; direct legacy invoice/refund links are withheld for Paddle until its own download/refund adapters are ready.

Original live Paddle invoices: a student may download only an owned, stored verified receipt via signed private broker. No local duplicate invoice or sandbox PDF is exposed.

The public Live Paddle customer portal is configured by the Cloud owner and exposed only through a student's verified receipt; users authenticate at Paddle. No token or raw card information enters Academy.
The Academy portal button remains hidden until ACADEMY_PADDLE_PORTAL_ENABLED=true and the Cloud owner has configured the live portal after QA.

Academy fixed-term paid expiry reminders: local deduplicated notification records on the exact active paid assignment within 72h. The worker is default-off. Existing Academy identities do not record email ownership verification; personalised expiry emails must remain off pending a verified-address workflow and approved mail delivery integration.

Signed Paddle refund status uses cumulative approved provider evidence and exact stored actual gross; partial refunds preserve access and full refunds use the existing exact-current-grant rollback logic. Academy refund reconciliation remains disabled until ACADEMY_PADDLE_REFUNDS_ENABLED is explicitly enabled after QA.

Approved refund status includes opaque credit-note references. Each original credit note requires authenticated student ownership and the exact local payment, then an independently checked Paddle refund PDF through the signed broker.

Academy Paddle checkout/fulfillment controls now have their own owner CAS revision and password/MFA audit. Enabling requires the exact current published catalog digest and a signed central readiness response, independently of the existing legacy payment policy. Local and central release-ready flags remain off pending QA.

Students may save a provider preference independently of payment approval; the existing exact-request cancellation and admission rules still apply. No payment details or card data are stored.
