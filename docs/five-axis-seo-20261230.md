# Harrab Cloud Academy — SEO/AEO/GEO/AIO/SXO staging

Date: 2026-12-30. This branch is not deployed.

The ecosystem plan, bilingual public copy and structured-data proposal are documented in Harrab Cloud's separate staging branch: https://github.com/yassinharrab2002/harrab-cloud/blob/8a7a62deb0cb964bd5533dd2d12fe62799e39cd1/docs/seo/five-axis-ecosystem-20261230.md

Academy changes preserve the existing four public indexable paths, owner-managed catalogue visibility, separate Academy accounts and public/private boundary. The Arabic and English FAQ is rendered by both public home renderers and uses identical JSON-LD text. Course markup is included only for visible course metadata. The optional llms.txt is derived from the existing public indexable path policy; it is not an access-control mechanism. Training crawler opt-outs are aligned with the Cloud and Developers policy without removing existing private route exclusions. No fake ratings, prices, accreditation or guaranteed learning outcomes are added.

Acceptance: the repository public SEO, public runtime and new five-axis render tests passed 12/12 on a focused cloud checkout of the exact source; syntax checks of changed server files passed. Full app verification, database-backed local HTTP acceptance and owner-controlled release/rollback remain outstanding. No DockPanel deployment or production change has occurred.

## Expanded independent acceptance

A full clone of this branch passed npm run check, 94/94 test:v2 tests after extending the existing isolated route fixture with the new editorial module, and 9/9 public SEO and render tests. A separate PostgreSQL 16 lab with a dedicated non-admin database login applied all 11 existing migrations. Eleven public service checks passed: eight localized pages and robots.txt, sitemap.xml and llms.txt; unauthenticated dashboard access returned the expected redirect. The curriculum was a synthetic fixture: no real curriculum key, student records, production database or DockPanel environment was used. The encrypted official curriculum acceptance and controlled deployment are separate outstanding steps.
