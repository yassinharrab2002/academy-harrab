# Academy V2 P01–P02 audit
Baseline: 9a1b45517868b4e95a6acadf103fc522731a30ff. Production untouched.
Session navigation fix d814dcd is one commit ahead and changes auth, service, startup and tests; kept separate pending integration review.

## Engineering findings
- Existing: scrypt, hashed session tokens, Secure HttpOnly cookies, origin validation, parameterized SQL, migration checksums and transactions, non-root Docker.
- Priorities: email ownership verification; explicit owner recovery instead of password reset on startup; distributed auth throttling; CSP nonces; pinned local browser Python runtime; separate migration/runtime DB roles; tested backup/restore; browser and accessibility tests.
- service.mjs is approximately 96 KB: split by domain incrementally.
- Existing deployment tests require disposable academy_test_ databases and COURSE_KEY. No execution evidence yet.
## Curriculum
Encrypted payload prevents direct lesson review. Baseline tests expect 372 lessons, 62 units, 12 tracks; 24 reference topics and debugging exercises.
Run node tools/audit-curriculum.mjs with COURSE_KEY injected securely in an isolated environment. Output is metadata only. Do not commit decrypted content or keys.
Manual review rubric: accuracy 15, clarity 15, symbols 10, examples 15, exercises 15, progression 10, errors 10, practices/security 10. Below 80 requires revision.
Skill matrix targets (coverage unverified): A0 computing and syntax; A1 fundamentals; A2 functions/files/Git; B1 OOP/SQL/testing; B2 APIs/concurrency/deployment; C1 specialization and capstone.
Closure requires actual test results, lesson-by-lesson review and gap matrix. Neither phase is closed.
