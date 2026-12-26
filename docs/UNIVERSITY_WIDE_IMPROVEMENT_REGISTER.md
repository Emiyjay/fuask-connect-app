# FUASK Connect — University-Wide Improvement Register

> Living product register. This document records unfinished, planned, and unverified work so that no screen or capability is mistaken for complete. It applies to the whole university, not only the Faculty of Computing.

## Product direction

FUASK Connect is intended to become a useful daily digital campus platform for students and authorised university personnel across FUASK. The Faculty of Computing may be the first rollout and validation environment; it is not the product boundary.

### Faculty of Computing population baseline — 2026-12-26

The Faculty General Course Representative supplied the combined departmental population estimate of **416 students**: CS 114, IT 50, SE 75 and CSE 177. The representative is also a FUASK Connect team member working on UI/UX design. The figures include the general faculty Course Rep population, Direct Entry and transfer students; they are not a Course Rep-only or UTME-only count. No admission-category subtotals were supplied, and the figures are not Registry-reconciled. See [Faculty of Computing Population Baseline](FACULTY_OF_COMPUTING_POPULATION_BASELINE.md). Do not hard-code this snapshot as a live metric or double-count the included groups.

Core organisational model:

`University → Faculties → Departments → Programmes → Levels → Members`

Shared platform capabilities (identity, search, notifications, messaging, support, moderation, audit and publishing) must be designed once and scoped by role and organisational authority.



## Master product blueprint

The product-wide scope, user personas, release phases, repository-grounded frontend/backend inventory, cross-cutting risks, acceptance standard and detailed audit template are documented in [Master Product Blueprint](MASTER_PRODUCT_BLUEPRINT.md). The timetable session/semester data model and migration strategy are in [Academic Schedule Integrity](ACADEMIC_SCHEDULE_INTEGRITY.md).

Use the blueprint as the product architecture and implementation-map reference. This register remains the operational source of truth for individual findings, placeholders, PR links, priorities and closure evidence.

## Repository baseline reconciliation — 2026-12-25

The frontend and backend `main` branch inventories were rechecked against GitHub on 2026-12-25. The following clarifications apply:

- The frontend main branch contains five primary tabs: Home, Learn, Market, Clubs and Profile. A notification route is present only in draft frontend PR #33, not the inspected main branch.
- Backend main contains routes/models for authentication, administration, announcements, groups, social, posts, materials, messages, student directory, marketplace, lost-and-found and timetable/exams.
- Backend main does not currently contain a dedicated course catalogue, curriculum-version, course-attempt, course-offering or academic-registration-plan model/route set.
- The inspected backend `server.js` calls `connectDB()` without awaiting it before starting the listener. This is a verified source-level readiness concern requiring a tested fix.
- Dashboard, Learn, Clubs, Market and Profile were inspected at source level. This does not constitute complete end-to-end or device verification.
- Learn uses `authStorage`; Clubs and Market use direct SecureStore token reads. Audit whether this creates inconsistent session behaviour across native and web builds before consolidating storage.
- Existing pull requests remain unmerged unless GitHub reports otherwise. PR implementation must not be described as shipped functionality.

## Status definitions

| Status | Meaning |
|---|---|
| Complete | Implemented, tested against acceptance criteria, and verified in the target environment. |
| Partial | Some behaviour exists; known gaps remain. |
| Placeholder | A visible, intentional marker or documented stub exists; functionality is not implemented. |
| Planned | Accepted work, not yet started. |
| Audit required | The screen or behaviour exists, but has not yet been inspected and tested in this programme. |
| Blocked | Cannot proceed until a named dependency or decision is resolved. |

**Important:** A screen must not be marked Complete merely because it renders or has a working button. Functional, permission, error, empty, loading, accessibility and responsive states must be considered.

## Placeholder policy

For every screen with unfinished work:

1. Record the screen and exact gap here.
2. Add an in-product placeholder only where it helps users understand what is available or coming next.
3. Use honest language such as “Coming later” or “Not available yet”; never imply a feature is working when it is not.
4. Do not expose internal developer notes, fake data, dead buttons, or misleading urgency.
5. Give each placeholder a tracking ID that links back to this register.
6. Remove the user-facing placeholder only after implementation, tests and verification pass.
7. Keep the register item until the acceptance evidence is recorded.

## Screen and module register

Initial inventory is based on the current repository route tree. Statuses are deliberately conservative until each screen is inspected and tested.

| ID | Screen / module | Current status | Improvement / verification required |
|---|---|---|---|
| UI-001 | Landing / public entry | Draft fix — PR #37 | Beta feedback reported desktop-mode layout problems. Draft frontend PR [#37](https://github.com/Emiyjay/fuask-connect-app/pull/37) makes the hero/logo and campus image viewport-aware, caps content width and ensures the public entry page fills/scrolls within the available height. Manual mobile, tablet and desktop browser checks remain required. |
| UI-002 | Get started / onboarding | Draft layout fix — PR #37; staff onboarding remains deferred | `app/get-started.tsx` routes student registration and login; staff registration remains unavailable pending approved staff identity-proofing and role-approval policy. Draft frontend PR #37 makes the choices scrollable and centres them in a bounded responsive panel. Do not connect staff registration to the existing endpoint until institutional authorisation is defined. |
| UI-003 | Registration | Audit required | Verify validation, admission-year rules, faculty/department/programme/level data, OTP recovery and error handling. |
| UI-004 | Login | Audit required | Verify secure session lifecycle, clear errors, password recovery and browser/native parity. |
| UI-005 | OTP verification | Audit required | Verify resend, expiry, throttling, contrast, accessibility and provider-failure messaging. |
| UI-006 | Forgot password | Audit required | Verify enumeration-resistant responses, expiry, recovery and session invalidation. |
| UI-007 | Home dashboard | Partial / audit required | Ensure useful, verified, role-aware information; avoid invented activity or empty decorative cards. |
| UI-008 | Learn / academic resources | Audit required | Verify resource discovery, ownership, academic scope, upload/download safety and empty states. |
| UI-009 | Clubs / communities | Audit required | Verify discovery, membership, leadership permissions, reporting and moderation. |
| UI-010 | Marketplace | Audit required | Verify listings, enquiries, safety guidance, reporting, seller controls and media limits. |
| UI-011 | Profile | Partial — About route fixed in draft PR #38; other placeholders remain | `app/(tabs)/profile.tsx` now routes About to the existing `/about` screen and redirects to login when no session exists. Notifications and Privacy/Security remain explicit placeholders pending their real screens and approved security/privacy behavior. Appearance works; Data and NDPR Rights links to `/privacy`. Profile editing and academic identity review remain open. |
| UI-012 | Student directory | Audit required | Verify search, faculty/department/level filters, privacy and server-side scope enforcement. The current directory response includes matriculation number, account status, verification status and (on the detail endpoint) last-active timestamp; define role-specific field visibility and minimise administrative data exposure. |
| UI-013 | Messages / inbox | Audit required | Verify conversation lifecycle, delivery state, blocking/reporting, notification preferences and secure media handling. |
| UI-014 | Message conversation | Audit required | Verify send/retry states, duplicate prevention, read/delivery semantics and accessibility. |
| UI-015 | Timetable | Audit required | Verify current term, department/level scope, update timestamps, conflict handling and offline-friendly display. |
| UI-016 | Lost and found | Audit required | Verify item lifecycle, contact privacy, claims, expiry and reporting. |
| UI-017 | Admin command centre | Audit required | Verify role separation, scoped administration, audit trail, safe destructive actions and operational visibility. |
| UI-018 | Admin student management | Audit required | Verify least privilege, search, status changes, audit records and prevention of privilege escalation. |
| UI-019 | HOD timetable management | Audit required | Verify department-bound access, validation, conflict prevention, publication and revision history. |
| UI-020 | About / privacy / terms | Partial — claims require verification | The pages render, but some statements require evidence review: Privacy says passwords are “encrypted”; About claims end-to-end encrypted messaging; Terms describe eligibility as current students and staff. Verify each statement against the implementation and approved institutional policy before presenting it as a guarantee. Also verify institutional relationship, policy ownership, effective dates, contact channel, route metadata and public accessibility. |
| UI-021 | Notification centre | Partial — frontend draft PR #33 | Backend inbox API is drafted in [backend PR #25](https://github.com/Emiyjay/fuask-connect-backend/pull/25); frontend inbox, profile navigation and dashboard unread badge are drafted in [frontend PR #33](https://github.com/Emiyjay/fuask-connect-app/pull/33). Both remain open and unmerged. Verify API integration, refresh/read states, accessibility and live delivery after staging deployment. |
| UI-022 | Campus guide / wayfinding | Planned | Verified searchable buildings, lecture halls, offices, library, labs and facilities; low-bandwidth list-first mode. |
| UI-023 | University announcements | Partial / audit required | Build trusted publishing lifecycle, verified issuer, audience scope, expiry, revisions and superseded/withdrawn states. |
| UI-024 | Student support / helpdesk | Planned | Create support requests with reference IDs, category, responsible office, status, updates and closure feedback. |
| UI-025 | University search | Planned | Search public information and permitted campus content while enforcing permissions and scope. |
| UI-026 | Service status / maintenance | Planned | Show affected services, incident state, expected updates and recovery notices without taking unaffected services offline. |
| UI-027 | New-student hub | Planned | Admission-to-campus checklist, verified contacts, orientation, academic setup and first-week guidance. |
| UI-028 | Public information / news | Planned | Publicly crawlable, editorially governed content with unique metadata, canonical URLs, sitemap and private-content exclusion. |
| UI-029 | Notification preferences | Planned | Let users control non-critical channels and categories while preserving essential emergency delivery rules. |
| UI-030 | Accessibility and low-bandwidth experience | Planned | Consistent text scaling, contrast, keyboard/screen-reader support, reduced motion and resilient loading. |
| UI-031 | Screen-state consistency | Planned | Establish reusable loading, empty, error, offline, permission-denied and unavailable patterns; apply consistently across screens without disguising server errors. |\n| UI-032 | Academic registration planner | Design baseline drafted | University-wide academic registration design is documented in [Academic Registration Intelligence](ACADEMIC_REGISTRATION_INTELLIGENCE.md). The current backend inspection found no course catalogue, curriculum, course-attempt, course-offering or registration-plan models/routes. Validate official rules and authorised data sources before implementation. |

## Backend and platform register

| ID | Capability | Current status | Improvement / verification required |
|---|---|---|---|
| API-001 | University organisation model | Audit required | Establish canonical faculty, department, programme and level identifiers; avoid client-trusted scope. |
| API-002 | Authentication and account lifecycle | Partial / audit required | Review OTP, password recovery, session/device revocation, suspension and privileged-account controls. |
| API-003 | Authorisation | Audit required | Centralise role and resource-scope checks; test cross-faculty and cross-department denial cases. |
| API-004 | Notifications and push delivery | Partial — durable inbox drafted; push lifecycle incomplete | Backend PR [#25](https://github.com/Emiyjay/fuask-connect-backend/pull/25) adds recipient-scoped inbox records and read/unread APIs; frontend PR [#33](https://github.com/Emiyjay/fuask-connect-app/pull/33) adds the inbox and dashboard unread badge. Still required: durable outbox/retries, multi-device token registry, push delivery, preferences and verified priority/urgency policy. Neither PR is merged or deployed. |
| API-005 | Background jobs | Partial — notification outbox drafted | Backend PR [#25](https://github.com/Emiyjay/fuask-connect-backend/pull/25) adds a MongoDB-backed notification outbox, atomic job claiming, bounded polling, stale-lock recovery, exponential retries (up to one hour), eight-attempt failure state and idempotent inbox fan-out. This is an initial in-process worker, not yet a separately scaled worker service. Add operational metrics, dead-letter inspection/replay controls and staging failure/restart tests before production. |
| API-006 | Official publishing | Partial / audit required | Issuer authority, drafts, approvals, scheduling, revisions, expiry, withdrawal and audit history. |
| API-007 | Search | Planned | Permission-aware indexing and query behaviour. |
| API-008 | Audit logging | Partial / audit required | Consistent actor, action, target, scope, timestamp and outcome; define retention and failure behaviour. |
| API-009 | Observability and health | Audit required | Readiness/liveness, structured logs, metrics, error tracking and actionable alerts. |
| API-010 | Backup and recovery | Audit required | Document backup scope, retention, restore procedure and perform a restore test. |
| API-011 | CI/CD and release safety | Partial / audit required | Reproducible installs, tests, security checks, staging validation, reversible releases and deployment evidence. |
| API-012 | Data lifecycle and privacy | Planned | Data minimisation, retention, export/deletion processes and privacy review. |
| API-013 | Upload and media security | Audit required | Type/size limits, access control, malware considerations, metadata handling and abuse controls. |
| API-014 | Rate limiting and abuse controls | Partial / audit required | Review per-route limits, account/device signals, enumeration resistance and monitoring. |
| API-015 | University-wide analytics | Planned | Measure successful tasks and service reliability, not just page views. |
| API-016 | Staff identity proofing and provisioning | Blocked — policy decision required | Review the existing public staff-registration endpoint. Define how employment is verified, who approves accounts, which roles can be assigned, and how access is revoked before exposing the workflow in the app. |
| API-017 | Active-session account-status enforcement | Fix drafted — CI passed; review pending | `middleware/auth.js` now checks `accountStatus === 'active'` on every protected request in backend draft PR [#20](https://github.com/Emiyjay/fuask-connect-backend/pull/20). The backend `test` workflow passed on the PR head commit; regression tests cover active, suspended, withdrawn, expelled and stale-token cases. Keep unmerged until the diff receives review. |
| API-018 | Messaging key authenticity and lifecycle | High — security review required | Client encrypts message payloads using NaCl box and stores keys locally; backend stores ciphertext and public keys. Review key authenticity/verification, key rotation/recovery, device changes, web localStorage/XSS exposure, and the exact security claim. Encryption alone does not prove protection against public-key substitution or compromised clients. |
| API-019 | Multi-device push registration | Partial — single-token design | `/auth/fcm-token` stores one `fcmToken` on the user document. Design per-device registrations with platform, token, last-seen, revocation and invalid-token cleanup; avoid one device overwriting another. |
| API-020 | Durable notification inbox and delivery | Partial — first inbox implementation drafted | Notification model and recipient-scoped read/unread endpoints are drafted in backend PR [#25](https://github.com/Emiyjay/fuask-connect-backend/pull/25); student inbox and unread badge are drafted in frontend PR [#33](https://github.com/Emiyjay/fuask-connect-app/pull/33). Academic events are now queued in the MongoDB outbox and delivered asynchronously with retries and recipient-level idempotency. Push delivery, preferences, multi-device tokens, delivery receipts, and operational replay/monitoring remain outstanding. |
| API-021 | Faculty-scoped dean administration and audit access | Fix drafted — backend CI passed; frontend CI pending | Backend PR [#21](https://github.com/Emiyjay/fuask-connect-backend/pull/21) applies faculty scope to Dean user/timetable counts, faculty-relevant announcements and audit records; it withholds global marketplace totals because Business records lack faculty ownership. Its backend CI passed (59 tests, 0 failures). Frontend PR [#32](https://github.com/Emiyjay/fuask-connect-app/pull/32) updates Dean announcement publishing and unavailable metrics; frontend validation is pending. Both PRs are draft/open and not deployed. |
| API-022 | Club creation governance and moderation | Audit / policy decision required | `routes/groups.js` allows any authenticated user to create a public club and immediately become its admin; no approval/moderation step is present in this route. Decide whether open creation is intended, and if so add reporting, abuse controls, ownership transfer and an approval or review lifecycle for official university-affiliated clubs. |
| API-023 | HOD timetable faculty attribution | Fix drafted — GitHub Actions passed | `routes/timetable-admin.js` accepted `facultyCode` from request bodies when creating or editing timetable entries and exams, despite the authenticated HOD having a canonical faculty scope. Backend PR [#22](https://github.com/Emiyjay/fuask-connect-backend/pull/22) derives department/faculty fields from the authenticated HOD and adds regression tests. GitHub Actions passed; additional provider checks remain queued. Draft/open; not deployed. |
| API-024 | Cohort material upload authorization | Fix drafted — backend tests passed (60/60) | `routes/materials.js` checked membership when reading cohort materials but did not check membership before uploading a shared material to a supplied cohort `groupId`. Backend PR [#23](https://github.com/Emiyjay/fuask-connect-backend/pull/23) validates the group and membership before file upload, with regression tests. Draft/open; not deployed. |
| API-025 | Private club metadata and roster access | Fix drafted — PR #24, CI pending | Backend PR [#24](https://github.com/Emiyjay/fuask-connect-backend/pull/24) now requires membership, creator ownership or super-admin authority to read private club details and member rosters, while preserving public-club visibility. Route-level regression tests cover public/private access, members and super-admins. Draft/open; not merged or deployed. |
| API-026 | Assignment-group source scope | Audit / policy decision required | `routes/groups.js` allows lecturers, HODs, Deans and super admins to generate assignment groups from any supplied `sourceGroupId`. The route does not verify that the caller's department/faculty scope owns or is authorised to use that source group, nor validate a bounded group-count/size value. Define which academic role owns each course/cohort source, then enforce server-derived scope and numeric limits before generating groups. |
| API-028 | Academic event notifications | Partial — initial event fan-out drafted | Backend PR [#25](https://github.com/Emiyjay/fuask-connect-backend/pull/25) now drafts targeted student inbox alerts for HOD class additions, class edits/removals, exam publication/withdrawal and official timetable PDF revisions. Events are queued in the MongoDB outbox and retried with bounded exponential backoff; cohort targeting uses department plus computed level/enrollment year, and per-recipient event keys prevent duplicate records after retries. Exam editing is not yet available in the current HOD screen. Test event targeting, deletion/retry semantics and high-volume behaviour before production. |
| API-027 | Messaging block enforcement | Audit / behaviour decision required | `routes/messages.js` rejects a send when the recipient has blocked the sender, but does not check the inverse relationship (sender has blocked recipient). Confirm the intended block semantics and enforce them consistently for send, conversation access and notifications, with tests for both directions. |\n| API-028 | Academic registration intelligence | Design baseline drafted — policy validation required | Design note: [Academic Registration Intelligence](ACADEMIC_REGISTRATION_INTELLIGENCE.md). Preserve carryovers across levels and semesters; register only when an approved current/special offering exists, otherwise retain as spilled over. Validate official curriculum, results, offerings, prerequisite, elective and credit-limit rules before coding. |



## Additional source-audit findings — 2026-12-25

| ID | Area | Evidence on inspected `main` | Required action |
|---|---|---|---|
| UI-033 | Session storage consistency across tabs | `utils/authStorage.ts` selects SecureStore on native and the configured web storage path on web. Learn and timetable use this abstraction; Clubs and Market were still using direct SecureStore. | Draft frontend PR [#38](https://github.com/Emiyjay/fuask-connect-app/pull/38) switches Clubs and Market to `authStorage`. This aligns their token lookup with the rest of the app in source, but browser/native login, reload, refresh and logout verification is still required. PR #38 is open and unmerged. |
| API-029 | Database startup and readiness | Backend `server.js` calls `connectDB()` without awaiting it, then immediately mounts routes and starts listening. `config/db.js` exits on initial connection failure, but the HTTP listener can begin before the connection promise resolves. | Await successful database connection before listening; add explicit readiness/liveness behaviour, graceful SIGTERM handling and startup failure tests. Do not report ready while MongoDB is unavailable. |
| SEC-003 | Inactive-account access on protected routes | Backend `middleware/auth.js` on `main` checks token validity, user existence and tokenVersion, but does not reject `accountStatus !== 'active'`. Backend PR [#20](https://github.com/Emiyjay/fuask-connect-backend/pull/20) drafts this enforcement and regression tests, but remains unmerged. | Review and merge only after validation; test suspended, withdrawn, expelled and reactivated accounts, including existing tokens and privileged roles. Verify the behaviour in staging before production. |



## Phase 1 detailed audit findings — dashboard, announcements and academic schedules

| ID | Area | Evidence on inspected `main` | Required action |
|---|---|---|---|
| UI-034 | Student timetable loading and error states | `app/timetable.tsx` previously converted independent class, exam and document failures into empty data. | Draft frontend PR [#34](https://github.com/Emiyjay/fuask-connect-app/pull/34) adds per-resource errors, retry actions, last-known-good retention, missing-session messaging and document-404 handling. Its current CI run failed at the pre-existing `AuthBackground` TypeScript error, not in the timetable code; responsive/auth-background fix PR [#31](https://github.com/Emiyjay/fuask-connect-app/pull/31) now contains the shared type correction. Re-run CI after dependency/base reconciliation and complete native/web manual checks. |
| UI-035 | Registration matriculation-serial guidance | Beta feedback found the serial-number field ambiguous even though the form already generated a matriculation preview. | Draft frontend PR [#36](https://github.com/Emiyjay/fuask-connect-app/pull/36) clarifies that students enter only the four numeric serial digits, preserve leading zeros and omit faculty/department codes, admission year and the DE segment. TypeScript/ESLint CI passed. Wording only; the underlying matriculation-format rules are unchanged, and this PR does not enable the Cyber Security DE format. Verify against the university's department-specific formats before broad rollout. |
| UI-037 | Admission-category-aware matriculation generation | Beta review confirmed Cyber Security DE `FUAS/CPC/CSE/YY/DE/NNNN`, Physiotherapy `FUAS/AHS/DT/YY/NNNN` and Community Health `FUAS/AHS/CHS/YY/NNNN`. | Frontend PR #36 and backend PR #26 draft the admission selector, confirmed department codes, server-side format checks and admission category persistence. Unsupported DE combinations and unconfirmed Transfer formats are rejected. Both must pass CI and be reviewed together; syntax validation is not proof of student identity. |
| UI-036 | Shared authentication background responsiveness | Beta screenshot of the registration route in browser desktop mode showed an oversized decorative university logo beneath the form; the shared `AuthBackground` stretched its image across the viewport. | Draft frontend PR [#31](https://github.com/Emiyjay/fuask-connect-app/pull/31) fixes the animated-image pointer-events typing issue and constrains the watermark to a centred, viewport-aware square (maximum 260px). TypeScript/ESLint CI passed; test registration, login, OTP and password recovery at mobile, landscape, tablet and desktop widths. Landing-page responsiveness remains a separate UI-001 audit item. |
| UI-038 | Learn, Clubs and Marketplace request reliability | Source audit found Learn could request cohort materials before `/groups/mine` had loaded, and all three tabs displayed empty states or alerts after failed reads rather than persistent retryable errors. | Draft frontend PR [#38](https://github.com/Emiyjay/fuask-connect-app/pull/38) waits for cohort membership before cohort-material reads, separates group/material errors, adds retryable errors for Learn/Clubs/Marketplace, and preserves last-loaded lists on refresh failures. Its first CI run exposed the existing `AuthBackground` animated-image `pointerEvents` type error; PR #38 now moves pointer events to a non-animated wrapper view and a fresh CI run is queued. Manual offline/401/500 and native/web tests remain outstanding. |
| API-030 | Academic-session and semester identity for schedules | Backend source confirms that `Timetable`, `ExamSchedule` and `TimetableDocument` have no academic-session/semester references. Student reads filter by department and computed level; the official PDF is destructively replaced by a unique department+level upsert. The current session helper assumes September and is not an approved calendar source. | Design documented in [Academic Schedule Integrity](ACADEMIC_SCHEDULE_INTEGRITY.md): governed session/semester records, student placement source, period-aware queries, versioned official PDFs, legacy-unassigned classification, human-reviewed mapping and rollback. Before code, confirm the official calendar, authority, student-placement source and PDF retention policy. No production data or backend schema changed. |
| API-033 | Department-specific matriculation format validation | Version 1 — draft implementation | Backend PR [#26](https://github.com/Emiyjay/fuask-connect-backend/pull/26) adds the confirmed Cyber Security DE format, AHS DT/CHS department codes, admission category persistence and tests; unsupported DE variants and unconfirmed Transfer formats are rejected. CI is running. | Merge only after CI and review pass, then coordinate with frontend PR #36. This validates syntax and known format rules only; it does not prove that FUASK issued a number or that the registrant is a student. The authoritative student registry/account-claim flow remains Version 2 (API-032). |
| API-032 | Student identity registry and account claiming | Version 2 — deferred | The current public registration flow can construct a plausible matriculation number and verify only control of the submitted email; no authoritative student registry or pre-verified student contact source has been confirmed. | Version 2 requirement: introduce an approved FUASK student-record source, secure one-time claim or authorised manual review, atomic one-account-per-record claiming, privacy-preserving responses and audit. This is deliberately not an immediate Version 1 blocker, but email OTP and format checks must never be described as proof of student status. |
| API-031 | Announcement publication lifecycle | `Announcement.published` defaults to true. The create route publishes immediately after role/scope checks; the current model has no draft, scheduled, approved, revision or withdrawal state. The delete route removes the record rather than preserving a withdrawn/superseded history. | Design a governed lifecycle with authorised drafts, review/approval where required, scheduled publication, revision history, expiry, withdrawal and audit events. Preserve the issuer's authority boundary and ensure notifications are emitted only for valid publication/state transitions. |

## Notification priority policy

| Priority | Meaning | Examples |
|---|---|---|
| P0 — Emergency | Immediate safety or institution-wide disruption | Evacuation, immediate safety alert, emergency closure. |
| P1 — Urgent action | Time-sensitive action with material consequences | Exam venue/time change, imminent registration deadline, account security action. |
| P2 — Important official | Verified information students should not miss | Approved university/faculty/department notices, scholarships. |
| P3 — Community / personal | User-specific social activity | Direct messages, group activity, marketplace enquiries. |
| P4 — Discovery / digest | Useful but non-urgent | Recommendations, weekly summaries, new community content. |

Priority must reflect impact, deadline and issuer authority, not a sender's preference. Every notification should explain what happened, why the recipient received it, whether action is needed, the next step and a safe destination link.

## University-wide governance requirements

- University-wide notices require an authorised institution-level publisher.
- Faculty and department notices must be restricted to their verified scope.
- Student organisations can publish only within their approved authority.
- A logo, letterhead, screenshot or forwarded message is not proof of issuer authority.
- Do not describe FUASK Connect as an officially endorsed university system unless that authorisation is confirmed.
- Keep private student data and authenticated content out of public search indexes and sitemaps.
- Use server-side authorisation for every protected resource; hiding a button is not access control.

## Definition of done

A feature can be marked Complete only when:

- The user journey and acceptance criteria are documented.
- Loading, empty, success, validation, error and offline/timeout states are handled where applicable.
- Responsive behaviour is checked on a narrow mobile viewport and a wider screen.
- Role and organisational-scope permissions are tested on the server.
- Automated tests pass and relevant manual checks are recorded.
- Accessibility and privacy implications are reviewed.
- The release is verified in the intended environment.
- Any temporary placeholder is removed or converted into a truthful ongoing state.

## Delivery sequence

1. **Foundation and audit:** map screens, roles, routes, models, APIs, CI and deployment dependencies.
2. **Stability and security:** fix verified critical issues, improve test coverage, health/readiness, auditability and recovery.
3. **Daily student experience:** onboarding, dashboard, academic information, announcements, messaging and notification centre.
4. **Campus usefulness:** campus guide, search, support and new-student hub.
5. **Public discovery:** governed public information, metadata, sitemap and clear separation from private app content.
6. **University rollout:** onboard faculties and departments using verified institutional data, scoped permissions, training and support.

## Confirmed code-inspection findings

These are source-code observations, not runtime verification. They must be retested on device and web before closure.

| Finding ID | Screen | Evidence in main branch | Required action |
|---|---|---|---|
| PH-001 | Get started — Staff Registration | `app/get-started.tsx`: action displays an alert with “Coming soon.” and does not navigate. Backend `routes/auth.js` does expose `/register/staff` and assigns the `lecturer` role after email OTP, but the inspected flow does not establish institutional employment verification. | Do not simply wire the endpoint to the button. First define staff identity proofing, approval, role assignment and account suspension rules with the university; then add end-to-end tests. |
| PH-002 | Profile — Notifications | Draft frontend PR [#33](https://github.com/Emiyjay/fuask-connect-app/pull/33) adds the `/notifications` destination and wires the Profile row. A source review found the initial error state could also show the “all caught up” empty state after a failed request. | PR #33 now suppresses the empty state when loading fails and labels unsupported destinations “Mark read” rather than falsely offering “Open”. Latest TypeScript/ESLint CI is queued; backend PR #25 must be reviewed/released with it. Notification preferences, push delivery and device registry remain future work. |
| PH-003 | Profile — Privacy and Security | `app/(tabs)/profile.tsx`: settings row falls through to a generic “Coming soon.” alert. | Build session/device, privacy and security controls; link the row to the real destination. |
| PH-004 | Profile — About FUASK Connect | Fix drafted in frontend PR [#30](https://github.com/Emiyjay/fuask-connect-app/pull/30): the settings row now routes to the existing `/about` screen. CI/review pending; not merged. | Verify the screen's security claims, product ownership/status and support contact. Do not build a duplicate About screen. |
| PH-005 | Privacy Policy — password storage wording | `app/privacy.tsx` says passwords are “encrypted”; backend authentication uses a password hash. | Correct the wording only after checking the current hashing implementation and confirm no plaintext passwords are stored or logged. |
| PH-006 | About — end-to-end encryption claim | `app/about.tsx` claims end-to-end encrypted messaging. Backend stores ciphertext and the client uses NaCl box, but the message screens import `utils/e2e.ts`, which registers recipient public keys through the backend without a user-verifiable fingerprint or signed key directory. | State the verified protection and limitations. Do not promise protection against a malicious/compromised key directory; design key verification, rotation, recovery and forward-secrecy improvements before making a strong E2EE guarantee. |
| PH-007 | Terms — eligibility and institutional authority | `app/terms.tsx` says the service is available to current students and staff; staff onboarding and institutional authorisation remain unresolved. | Confirm intended eligibility, service operator, policy owner and approved contact channel before treating the terms as final. |
| SEC-001 | Protected routes — inactive account sessions | Draft backend PR [#20](https://github.com/Emiyjay/fuask-connect-backend/pull/20) passes its `test` workflow; not yet merged or deployed. | Complete code review and verify role exceptions and account lifecycle behaviour before production release. |
| SEC-002 | Encrypted messaging — public-key trust | `utils/e2e.ts` uses NaCl box with locally stored keys and retrieves recipient public keys from the backend; the reviewed code does not show a user-verifiable key fingerprint or signed key directory. | Threat-model key substitution, rotation, multi-device access and web key storage. Adjust About/chat wording to match the verified threat model. |
| SEC-004 | Browser messaging session and key-storage compatibility | `app/messages/index.tsx` and `app/messages/[userId].tsx` still read auth tokens/user data directly from SecureStore. They import `utils/e2e.ts`, which also uses SecureStore directly. A separate `utils/crypto.ts` contains a browser localStorage branch but is not imported by these message screens. | Audit the actual web runtime path. Use the shared authStorage for session data; do not move private encryption keys into plain localStorage as a quick fix. Choose a browser key-vault design or explicitly gate messaging on web until secure key persistence and key verification are implemented. |
| SEC-005 | Matriculation serial guessing and student identity enumeration | In the draft backend matriculation validator (`fix/department-admission-matric-formats`), the serial check accepts any non-zero four-digit value; therefore a value such as `0500` passes syntax validation even though no registry record has been established. The Faculty General Course Representative supplied department population headcounts (CS 114, IT 50, SE 75, CSE 177), but these are not verified highest serials and must not be treated as numeric ceilings. The inspected `POST /api/auth/register/student` route also returns a distinct `409` response when a matriculation number is already registered, versus `201` for a newly created account, exposing an account-existence signal. Its registration limiter is five requests per IP per hour; this is a useful baseline but is not a distributed or per-record identity-claim control. | Do not rely on serial-range guessing as identity proof. Implement an authoritative student-record lookup and one-time atomic claim as API-032; remove the account-existence signal from public registration responses without breaking safe recovery for legitimate existing users; apply layered rate limits (IP, device/session and record-claim controls where appropriate), monitoring and abuse alerts. Use the population figures only as contextual headcount data unless the Registry confirms serial-allocation rules. Test repeated guesses, response equivalence, distributed attempts, boundary values, duplicate claims, concurrent claims and cross-department attempts. |

## Change log

- 2026-12-25: Initial university-wide screen and platform register created. Inventory statuses are provisional pending screen-by-screen audit.
- 2026-12-25: Added four confirmed placeholder findings from frontend main-branch source inspection; no UI code changed.
- 2026-12-25: Refined PH-004 after inspecting the full route tree: the About screen exists; the defect is the unconnected Profile settings row, not a missing screen.
- 2026-12-25: Notification implementation review found a single FCM token field and immediate push helper without a durable inbox/retry lifecycle in the inspected code; recorded as API-019 and API-020.
- 2026-12-25: Profile About navigation fix drafted in frontend PR #30; existing screen reused, CI/review pending, not merged.
- 2026-12-25: Cross-checked the staff-registration placeholder against the backend. An endpoint exists, but its role provisioning requires an explicit institutional identity-verification and approval decision before frontend integration.
- 2026-12-25: Added three policy/security wording findings after inspecting About, Privacy and Terms source. Their claims remain unverified and must not be represented as security guarantees until checked.
- 2026-12-25: Backend auth middleware review identified a potential session-revocation gap for non-active accounts; a fix and regression tests were drafted in backend PR #20. The backend test workflow passed; code review remains pending and nothing is deployed. Messaging encryption key authenticity/lifecycle also requires threat modelling.
- 2026-12-25: Admin-scope audit found Dean student-directory access is faculty-scoped, but admin overview and audit endpoints currently use global filters for Dean roles. Recorded as API-021 for role-matrix confirmation and correction. Club creation is also open to any authenticated user with immediate creator-admin membership; recorded as API-022 for governance review.
- 2026-12-25: Frontend PR #30's CI exposed a pre-existing TypeScript error in `components/AuthBackground.tsx` (`pointerEvents` is not accepted on `Animated.Image`). Isolated fix drafted in frontend PR #31; TypeScript and lint validation passed.
- 2026-12-25: Dean scope correction drafted in backend PR #21 and frontend PR #32. Backend CI passed all 59 tests; frontend validation exposed a nullable marketplace count handling issue and the pre-existing AuthBackground TypeScript error. Nullable handling was corrected; PR #31 contains the independent AuthBackground fix. Changes remain draft/open and are not deployed.
- 2026-12-25: Timetable audit found HOD create/edit endpoints trusted client-supplied faculty attribution. Recorded as API-023; backend PR #22 derives attribution from the authenticated HOD and adds regression tests. GitHub Actions check suite passed; additional provider checks remain queued.
- 2026-12-25: Materials audit found cohort membership was enforced on reading shared materials but not before uploading to a cohort. Recorded as API-024; backend PR #23 adds pre-upload group/member checks and tests. Backend CI passed all 60 tests.\n- 2026-12-25: Backend PR #24 private-club read-access workflow completed successfully; PR remains draft/open and unmerged.\n- 2026-12-25: Added the Academic Registration Intelligence design baseline. Backend inspection found no academic catalogue, curriculum, course-attempt, course-offering or registration-plan models/routes; the existing computed user level is not sufficient for academic planning. Documented multi-semester carryovers/spillover, offering-aware registration priority, prerequisites, elective policy, credit validation, deferment/resumption, scoped academic roles, auditability and unresolved FUAS policy questions. No academic registration code or production data changed.

- 2026-12-25: Drafted the student notification centre and dashboard unread badge in frontend PR #33. CI initially exposed the pre-existing `AuthBackground` pointer-events typing error; the isolated wrapper fix from PR #31 was included so this branch can validate independently. Backend PR #25 now adds targeted cohort notifications for HOD timetable/exam publishing, changes, withdrawals and official timetable PDF revisions, with recipient/event deduplication. Backend CI passed on the latest PR head; frontend validation is queued. No PR merged or production deployment performed.

- 2026-12-25: Extended backend notification PR #25 with a MongoDB outbox, atomic worker claims, stale-lock recovery, bounded polling, exponential retry/backoff and idempotent announcement/academic fan-out. The worker starts after MongoDB connects. Frontend PR #33's first CI run found one JSX apostrophe lint error; it was corrected, and a fresh validation run is pending. No merge or production deployment.

- 2026-12-25: Added UI-033 after comparing token access in Learn, Clubs and Market. Learn uses the shared authStorage abstraction; Clubs and Market directly call SecureStore. Native/web parity requires testing before consolidating.
- 2026-12-25: Added API-029 after inspecting backend startup: server.js does not await connectDB() before listening. Database readiness, graceful shutdown and startup failure behaviour require a tested correction.
- 2026-12-25: Added SEC-003 to distinguish the current main-branch auth middleware from the proposed inactive-account fix in backend PR #20. Main still lacks the accountStatus active check; the PR is unmerged.

- 2026-12-25: Phase 1 source audit found that the student timetable screen maps individual API failures to empty states; added UI-034 to distinguish unavailable data from confirmed empty schedules.
- 2026-12-25: Timetable and exam schemas/routes have no academic-session or semester identifier, and student reads are filtered by department/current computed level only. Added API-030 for session-aware schedule integrity and safe migration.
- 2026-12-25: Announcement creation currently publishes immediately and deletion removes the record; no draft/scheduled/revision/withdrawal lifecycle is represented in the inspected schema/routes. Added API-031 for governed publication lifecycle.

- 2026-12-25: Implemented the first UI-034 correction in frontend draft PR #34. Class, exam and official-document requests now retain independent error states; failed refreshes do not clear previously loaded data; the document endpoint's 404 is treated as no published PDF. No backend changes, merge or deployment. CI workflow runs were not present for the PR head at the time of inspection; manual native/web verification remains outstanding.

- 2026-12-25: Follow-up to UI-033: timetable now reads its session through the shared `authStorage` abstraction in draft frontend PR #34 rather than calling SecureStore directly. This should align native and web storage behaviour for this route; runtime parity tests are still required. Clubs and Market remain outstanding.

- 2026-12-26: Completed the API-030 design pass after inspecting the live backend schemas and routes. Added `docs/ACADEMIC_SCHEDULE_INTEGRITY.md` to specify governed session/semester records, explicit student placement, period-aware reads/writes, non-destructive timetable-PDF versioning, legacy-unassigned classification, human-reviewed migration, acceptance tests and rollback. No backend code, production data or academic calendar was changed. Institutional decisions remain open before implementation.

- 2026-12-26: Beta feedback confirmed the shared authentication background can overwhelm the registration layout in browser desktop mode. Updated frontend PR #31 to use a bounded, centred, viewport-aware watermark and retain the pointer-events type fix; CI is running and real-device/browser verification is still required.
- 2026-12-26: Beta feedback identified ambiguity in the registration serial-number field. Added explicit four-digit serial guidance in frontend PR #36; this changes wording only and does not alter the university's matriculation formats.
- 2026-12-26: Closed the source-audit gap for direct SecureStore reads in Clubs and Marketplace with frontend PR #35 using shared authStorage. Native/web runtime verification remains required.
- 2026-12-26: Recorded student registry and secure account claiming as API-032, a Version 2 capability. Registry access and verified student contact channels remain unknown; no automatic identity approval is introduced in Version 1.
- 2026-12-26: Added SEC-005 after inspecting the draft matriculation validator: any non-zero four-digit serial (including `0500`) passes the format check. Clarified that Faculty General Course Representative population figures are headcounts, not proven serial ceilings. The remediation is registry-backed one-time identity claiming, privacy-preserving responses, rate limits and enumeration monitoring—not an arbitrary population-based serial cap. No runtime code changed.

- 2026-12-26: Further registration source inspection found the current frontend preview and backend matriculation validator do not support the confirmed Cyber Security Direct Entry `DE` segment. The current registration catalogue also lacks beta-confirmed Allied Health codes `DT` (Physiotherapy) and `CHS` (Community Health). Recorded UI-037/API-033 as a Version 1 format-generation requirement; the serial wording PR #36 must not be treated as a complete matriculation-format fix. Transfer format remains unconfirmed.

- 2026-12-26: Frontend PR #31 passed TypeScript and ESLint CI after the shared AuthBackground pointer-events and watermark sizing correction. Frontend PR #35 also passed TypeScript and ESLint CI after standardising Clubs and Marketplace on authStorage. Both remain draft/open and require browser/native manual checks; neither is merged or deployed.

- 2026-12-26: Frontend PR #36 passed TypeScript and ESLint CI for the registration serial-field copy. Its scope is intentionally limited to wording; UI-037/API-033 remain required before the form can correctly generate the confirmed Cyber Security Direct Entry format and other department-specific variants.

- 2026-12-26: Implemented a draft Version 1 matriculation-format correction across frontend PR #36 and backend PR #26. Confirmed formats: Cyber Security Direct Entry `FUAS/CPC/CSE/YY/DE/NNNN`; Allied Health Physiotherapy `FUAS/AHS/DT/YY/NNNN`; Community Health `FUAS/AHS/CHS/YY/NNNN`. The `DE` segment is not assumed for other departments. Transfer students receive a new FUASK matric number, but the Registry's exact format remains unconfirmed, so generation is blocked rather than guessed. CI was queued/in progress at documentation time; no manual or production verification is claimed.

- 2026-12-26: Created frontend PR #37 for the public landing and get-started screens after code inspection found the landing page's hero/image sizing and the onboarding screen's non-scrollable, full-width desktop layout. The change uses viewport-aware image sizing, bounded content widths and scrollable onboarding content. CI/manual device checks pending; no merge or deployment.

- 2026-12-26: Created frontend PR #38 after source-auditing Learn, Clubs, Marketplace and Profile. The change standardises token access through `authStorage`, fixes the Learn cohort-load race, adds retryable resource errors instead of false empty states, and wires the existing About route. Notifications and Privacy/Security remain explicit placeholders; About's encryption claims need a separate audit. No merge or deployment.

- 2026-12-26: Messaging source audit found a split implementation: message screens use `utils/e2e.ts` and direct SecureStore calls, while a separate `utils/crypto.ts` has a browser-storage branch but is not imported by those screens. Added SEC-004; browser messaging must not be made to appear supported by placing private keys in plain localStorage. Key authenticity remains SEC-002/PH-006.

- 2026-12-26: Reviewed notification inbox PR #33 against backend PR #25. The screen already had read/unread, mark-all-read, pull-to-refresh and a profile destination. Fixed a false “all caught up” empty state on API failure and clarified notifications without a supported route as “Mark read”. Latest frontend CI is queued. No merge or deployment.

- 2026-12-26: Recorded the Faculty of Computing combined population baseline as 416 students: CS 114, IT 50, SE 75 and CSE 177. The user-supplied count combines the general Faculty Course Rep join with Direct Entry and transfer students; no category subtotals were supplied. Added a dedicated baseline document and references in the blueprint/register and PR #29. This is not a Registry-certified or live count; no dashboard hard-coding or production data change was made.

- 2026-12-26: Follow-up registration-route audit confirmed an account-enumeration signal: `POST /api/auth/register/student` returns `409` for an already-registered matriculation number and `201` for a newly created account. The current route limiter is five registration attempts per IP per hour. Added these verified observations to SEC-005; no runtime code changed.


---

## Release audit update — 26 December 2026

This section supersedes earlier PR-state notes where they conflict with the current repository and production state.

### Current repository baselines

- Frontend `main`: `04aab17346edb6c18aba7470db98ff829dc0f821`.
- Backend `main`: `8b18a6dab4df3775d772adb66a9a446e1eeaff3e`.
- Frontend runtime release includes Campus Pulse, timetable error handling, notification inbox, admission-specific registration, HOD timetable editing, shared tab session/error states, Dean-scoped actions and responsive public onboarding.
- Backend runtime release includes recipient-scoped notification inbox/outbox, admission-specific matric validation, health/readiness probes, OTP response privacy hardening, and authenticated HOD timetable scope enforcement.
- The latest commits after the runtime release are documentation-only. Verify the latest Vercel/Render deployment state before treating a documentation commit as a new runtime release.

### Released capabilities

| Capability | Current state | Remaining boundary |
|---|---|---|
| Campus Pulse dashboard | Released | Broader academic data coverage remains incremental |
| Timetable error/retry states | Released | Manual Android/web acceptance still required |
| Persistent in-app notification inbox | Released | No push delivery, device registration, preferences or quiet hours |
| Notification outbox | Released | Worker runs inside the API process; enqueue failure reconciliation remains open |
| HOD timetable management | Released | Manual HOD role and conflict testing remains required |
| HOD timetable scope | Server-derived on admin routes and hardened on legacy write routes | Continue role/scope regression tests |
| Dean dashboard actions | Released | Marketplace totals remain unavailable without verified faculty ownership |
| Responsive landing/onboarding | Released | Manual viewport acceptance remains required |
| Admission-specific matric formats | Released | Registry identity proofing is not implemented |
| OTP/password-reset privacy handling | Released | Continue abuse/rate-limit and provider-failure monitoring |
| Health/readiness probes | Released and externally smoke-tested | Render health-check setting has not been changed to `/health/ready` |
| Release tester matrix | Documented | Human execution and evidence collection still required |
| Staging performance programme | Documented; guarded k6 script added | No load/stress/soak test has been run |

### Registration rules currently implemented

- UTME remains the default for legacy clients.
- Confirmed CSE Direct Entry pattern: `FUAS/CPC/CSE/YY/DE/NNNN`.
- Confirmed Allied Health codes include `AHS/DT` and `AHS/CHS`.
- Unsupported department-specific Direct Entry patterns are rejected.
- Transfer registration remains blocked until Registry confirms the official FUASK-issued format.
- Serial syntax is four numeric digits with leading zeros preserved. Department headcounts are not serial ceilings.
- Matriculation syntax and email OTP do not prove student identity.

### Open risks and dependencies

1. **Registry-backed identity claim:** obtain an approved Registry data source, verified contact process, single-use claim mechanism and audited manual-review workflow.
2. **Notification targeting:** current level targeting derives cohort from `enrollmentYear`; repeating, deferred and transferred students may not map correctly. Replace with authoritative academic enrolment/cohort assignments.
3. **Notification recovery:** academic writes can succeed while outbox enqueue fails. APIs return `notificationStatus: not_queued`, but a durable reconciliation/recovery workflow is still needed. Ensure publishing UIs display that status.
4. **Worker operations:** add independent worker lifecycle/health, queue-depth metrics, retry/dead-letter alerts and controlled shutdown.
5. **Browser session security:** the old broad cookie-session branch was closed. A clean HTTP-only cookie + CSRF design, frontend transport integration and staging E2E tests remain unimplemented.
6. **Messaging security:** source assessment and device/key-management design are documented; do not claim independently verified end-to-end encryption until protocol, device identity, key rotation/recovery and multi-device behavior are audited.
7. **Super-admin timetable command centre:** deferred until server-side role/permission, department scope, audit and role-assignment workflows are designed and tested.
8. **Dependency security:** a Vercel build reported 37 npm vulnerabilities, including 2 critical. Audit the exact dependency tree and exploitability; do not use blind `npm audit fix --force`.
9. **Load validation:** k6 is staging-only and has not been executed. No capacity or SLO claim is approved.
10. **Render service inventory:** the second service `fuask-connect-backend-1` was previously observed failing MongoDB authentication and has an unknown purpose. It remains untouched pending ownership confirmation.

### Immediate next priorities

- Execute the tester matrix on real Android and web devices and attach build-SHA evidence.
- Complete notification failure recovery and authoritative cohort targeting.
- Resolve the dependency audit, prioritising the two critical findings.
- Build a clean browser-session security implementation.
- Continue the Learning Hub, announcements governance, academic calendar and student support workflows.
- Design the super-admin role model before implementing its UI.
- Keep the academic registration planner behind verified curriculum, offering, prerequisite and Registry rules.


### Production deployment evidence — 26 December 2026

- Render production service `fuask-connect-backend` is live on backend main `8b18a6dab4df3775d772adb66a9a446e1eeaff3e` (deployment `dep-dcnve815efls73e83e90`). This includes the notification, admission-format, OTP privacy, health-probe and HOD-scope runtime changes.
- Vercel runtime deployment `dpl_wG4WDnG6szwMgfyD6uJLcfznUdp1` for frontend commit `5ea075a1fd02cc97af2b9ebd43fdfa5bfa5f7233` reached `READY`. The later frontend main commit `04aab17346edb6c18aba7470db98ff829dc0f821` contains documentation-only changes and its Vercel build was still `BUILDING` at this audit.
- Smoke checks: production homepage and `/register` returned HTTP 200; unauthenticated `/notifications` redirected to login; `/health/live` and `/health/ready` returned HTTP 200; unauthenticated `/api/notifications` returned HTTP 401.
- The Render health-check path has not been changed; the new readiness endpoint is available and verified, but Render service configuration still needs an explicit update and subsequent deployment check.
