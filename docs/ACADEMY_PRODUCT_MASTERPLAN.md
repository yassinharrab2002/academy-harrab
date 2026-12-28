# Harrab Cloud Academy — product rebuild program

## Architecture contract and scope

This is the expanded LMS + browser IDE + Developer Portfolio program, based on Studio V3 candidate f31bd48. Studio V3 is not published; production remains f77e668. All new milestones use one development branch; no DockPanel update before exact isolated acceptance and explicit production approval.

**Constraints:** independent Academy PostgreSQL schema/runtime, owner-only administration, existing student account/session/entitlement and payment lifecycle, Morocco-local persistent data; no new external service, no shell on the primary server, no cross-account code or results. The current 4 GB server should serve static editor/runtime assets and bounded metadata queries; Python executes in an opaque sandboxed browser worker. Neither public profiles nor external integrations default to on. A public profile is a separate consent surface from private student details. All metrics are calculated from actual persisted events; "self-recorded" and "verified assessment" are never conflated. No fake counters, fake worker/queue health, fabricated skills or non-functional buttons.

## Existing implementation audit (at f31bd48)

| Area | Already present | Required work in this program |
|---|---|---|
| App shells | Student/owner Studio shell, mobile drawer, RTL/LTR layout, CSS isolated from legacy | Refine premium indigo system, collapsible rail, theme preference/system, accessibility/visual audit, localized all routes |
| Student | Actual dashboard, next lesson, quotas, roadmap, study goal, notes, library, projects, achievements, certificates, account/security/support | Distinct profile, consent/public portfolio, heatmap/streak, transparent XP, skill/assessment insights, recommendations, study calendar, challenges |
| Curriculum | Encrypted original 372 lessons/62 units; V2 draft hierarchy, import, revisions, release preview and activation gates; old live tools retained | Visual builder, prerequisites, lesson editor, question bank, scheduled publishing workflow with owner approval, full English source translation |
| IDE | Local Pyodide in sandboxed opaque iframe and per-run worker; 6-second execution, bounded output, local asset allowlist; draft/restore per project; no server shell | Local/lazy Monaco, file tree, tabs and multi-file virtual project; scoped autosave/history, unit tests, allowlisted package and restricted terminal design, export/reset, formatter/analyzer, safe debugging, resource display, hints/tutor |
| Owner | Real owner summary, directory, enrollments, plan drafts, entitlements, curriculum, releases, support, subscriptions, settings, certificate/audit controls | Dashboard metrics, separate visual management queues, learning intelligence, lab telemetry (requires privacy/limits), notifications/templates, translation workflow, security center, health/backup read-only reports; media/AI only when actual supported backend exists |
| Localization | AR/EN chrome, direction-aware reading, source-bound English overlay mechanism | Actual translation of all existing original Arabic content requires a learner-text export; do not pretend untranslated content is English. Translate questions and options by stable grading index before saying assessments are bilingual. |

## Information architecture

**Public:** Overview, catalogue, learning paths, verification, optional public profile `/u/:username` (only explicitly published fields), sign in/register/recover.  
**Student:** Overview, My learning (path, lessons, study calendar, notes), Practice (lab, challenges, projects, assessments), Career (profile, portfolio, certificates), Account (membership, notifications, security, privacy, support).  
**Owner:** Overview, People, Learning (courses/paths/curriculum/lesson content/question bank/exams/projects/certificates), Lab operations (only real execution information), Engagement (announcements/notifications/support), Analytics, Localization, Security/audit, Platform health/settings/backups. Public routes never reveal privileged navigation or private identifiers.

## Milestones and acceptance

P01 — Reusable foundation & genuine learner overview: meaningful typography/indigo actions, responsive shell, accessibility, real learner activity and study heatmap/streak, points with documented non-certified formula, progress and next-action links. Unit tests and route/visual fixtures.
P02 — Private developer profile and consent-based public profile/portfolio: unique usernames; opt-in public fields, explicit publication/revocation; native DB constraints, exact account isolation, no private email/notes/session/learning details; pagination and anti-enumeration. Real PostgreSQL authorization tests and migration bridge plan.
P03 — IDE foundation: lazy local editor, multi-file tabs/virtual workspace, sandboxed execution preserving strict no-network CSP, safe file paths and limits, no server execution. Test browser worker and malicious input isolation. Autosave/history/export must be scoped to identity/project and retain ownership/entitlement.
P04 — Integrated learning workspace and exercises: responsive resizable desktop panes, mobile tabs, explicit study lease, test runner and project workflows, daily challenges with genuine recorded result; no hidden grading answers sent prematurely. Debugger/formatter/analysis must be implemented and bounded; package installation only a fixed offline allowlist, no arbitrary remote packages. A constrained local hint system can precede a true AI tutor; do not call deterministic hints AI.
P05 — Owner product console: actual metrics and drill-downs, student/profile controls, curriculum builder and question bank, publication review/scheduling with explicit activation, assessment analytics, real monitoring/audit/security/health, settings/localization. Any lab telemetry must omit code and private output and distinguish browser-reported counters. Backups/restore must reflect actual local configuration; no automatic destructive recovery.
P06 — Complete localization and cross-cutting acceptance: source-approved translation of original and custom content, accessibility/keyboard/focus/reduced motion/WCAG contrast, secure empty/error/loading states, browser mobile/tablet/desktop and dark/system themes, real 372-lesson PostgreSQL/Docker acceptance and owner/student authorization review. Feature names never claim functionality before required tests pass.

## Deployment/rollback

Development only. Migration ledger rejects unknown migrations/hash drift. Any new additive migration requires an exact compatible rollback image and staged test against an existing schema before production. Activate no new entitlement or public profile by default; owner-controlled publication remains explicit. An encrypted database backup is recommended before any production migration; code rollback is not data recovery. Do not run arbitrary user Python or terminal commands on harrab-server. Do not change the existing Academy database URL, secret keys, domain, or DockPanel service identity.

### P01 implementation checkpoint
- Implemented independent product dashboard with actual 84-day indexed usage history, capped study-day streak, transparent derived XP, real exam passed units, recommendations from currently permitted lessons, allowance, weekly study goal and functional tool destinations.
- Local pinned font assets (Inter, IBM Plex Sans Arabic, JetBrains Mono) are streamed only from a small same-origin allowlist with immutable cache; no external font requests. Explicit light/dark/system preference and a keyboard-accessible desktop collapsible sidebar.
- Verified 92 V2 tests + 25 UI tests (117 total). Chromium fixture: 12 dashboard checks, Arabic/English × 390/768/1366 × light/dark, no horizontal overflow, local fonts, mobile drawer, desktop collapse. Browser used synthetic fixture values, not live statistics. No migration or production update.
- Daily graded challenges, full calendar/skill intelligence, profile and IDE enhancements continue in subsequent milestones.
