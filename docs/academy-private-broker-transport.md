# Private Academy commerce broker transport
The broker endpoint remains a fixed HTTPS internal hostname and the existing HMAC request/response protocol. Runtime configuration can provide the following additional paired settings:
- ACADEMY_COMMERCE_BROKER_CONNECT_IP: an explicitly configured private IPv4 address.
- ACADEMY_COMMERCE_BROKER_CA_B64: one base64-encoded, self-signed private CA certificate (public certificate only).

The private transport connects only to that address, retains the exact configured Host and TLS hostname, validates certificates with the dedicated trust anchor, sends a fixed Content-Length, bounds responses and never follows redirects. It does not modify system DNS, global certificate trust, or TLS verification. The existing origin and shared key remain server-only configuration. Both payment activation and automatic fulfillment remain independently controlled and disabled by default. Deploy the pinned client after isolated acceptance; configure the private ingress and least-privilege firewall rule separately, then verify signed responses with payment gates disabled. No private key or shared secret belongs in Git.
