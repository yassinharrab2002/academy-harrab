# Academy 2.0 workspace redesign — 2026-12-28

## Scope

This is a development-only visual and navigation candidate based on the isolated acceptance-passed Academy 2.0 commit 3ec6cd3. It does not activate V2 or change the production DockPanel branch. The official Harrab Cloud local SVG and Cloud/Developers/Academy bar are retained. Old global mobile nav/header/footer rules are overridden on the new surfaces rather than changing the encrypted curriculum or private legacy editor runtime. Student and owner workspaces have separate responsive navigation, active markers and mobile shortcuts; URLs remain authorized by the existing server. Forms remain server-bound with original field names and methods.

- Public pages and active-release catalogue use actual configured plan and published curriculum metadata.
- Login/register use a new bilingual welcome/form layout. Read-only account conflict messaging remains generic; concurrent duplicate registration now returns the same wording. This does not establish the cause of any earlier live signup failure. No new grants or auth bypasses.
- Learner dashboard: suggested next lesson, real allowance and progress, real metrics/tools, and compact responsive navigation. Lesson workspace: mobile-collapsible outline, explicit start/pause and unchanged study lease checks. Python workspace: IDE editor toolbar and console, original sandbox/runtime. Shared student pages, account, notifications, study, reference, assessments, projects, achievements, certificates and support adopt the new workspace. Notifications only read the current student's journal and current announcement.
- Owner console: live metrics separated from draft release state, grouped modules, student review rows, collapsible curriculum and commercial plan creation, access policies, release/activation/subscription/settings pages, and text-only support inbox. No change to permission, enrollment, activation, MFA, transaction, database-schema or billing rules.
- Language preference returns only to an explicitly allowlisted local page, with same-origin enforcement.

## Verified evidence

- Full source syntax: `npm run check`, exit 0.
- `npm run test:v2`: 92/92 passing (including real local pinned Python runtime).
- `node --test tests/academy-redesign.test.mjs tests/ecosystem-ui.test.mjs tests/workspace-redesign.test.mjs`: 15/15 passing, including actual public service routes using synthetic assets and a read-only DB fixture.
- Chromium 158: 160/160 fixture render/navigation checks, 40 routes/variants, Arabic and English, 390×844 and 1366×900. Tested existing publicly served CSS combined with the candidate's source styles; checked product bar, viewport overflow, non-overlay footer, mobile menu, role navigation, collapsible drafting, and reader outline/lesson progression using synthetic endpoints. Actual legacy settings, notifications, achievements, reference, certificate verification and legacy owner report routes were exercised using synthetic read fixtures. Additional 36/36 dark-mode and compact viewport checks (320, 430, 1366) on six key surfaces. This is browser fixture acceptance, not physical iPhone/WebKit or live enrolled learner/owner acceptance.
- No production DB, credentials, data, or live customer sessions were accessed or changed. The encrypted real 372-lesson curriculum acceptance was previously verified at 3ec6cd3; the new candidate must run the isolated acceptance command before deployment.
- `ops/run-v2-isolated-acceptance.sh` now includes 15 workspace regression checks within the isolated Docker image before the existing encrypted curriculum, deployment, activation and mapping tests.

## Deployment

Keep the existing DockPanel runtime branch, no force-push. The compatible rollback bridge be392480ca784d68819ddb6ee831b0e8781d17c8 and the V2 candidate contain byte-identical Dockerfile and migration 0005. The legacy bridge's deliberate V2-active startup refusal belongs to its rollback code; retain the tested V2 runtime startup on the new candidate, not the legacy refusal. Make the new release a descendant of both histories. Verify the exact candidate in the isolated harness before updating DockPanel. Manual Deploy Now and explicit V2 activation are separate. A code rollback is not a database restore; an encrypted local backup before production migration remains recommended. Do not roll back to the legacy bridge after V2 activation and live V2 writes.
