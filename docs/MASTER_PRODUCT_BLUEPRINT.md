# FUASK Connect — Master Product Blueprint

**Version:** 0.1  
**Baseline date:** 2026-12-25  
**Scope:** University-wide product direction and repository-grounded implementation map  
**Status:** Working blueprint; screen-level audit and acceptance evidence remain in progress.

## 1. Product definition

FUASK Connect is intended to be a trusted, useful digital-campus platform for students and authorised university personnel across the Federal University of Applied Sciences, Kachia. It is not merely a login system, social feed, notification app or Faculty of Computing project.

The product should help members complete real campus tasks: understand what is happening, find the right academic information, communicate with the right people, discover campus services, participate in communities and navigate the institution.

The Faculty of Computing may serve as an early validation environment. Product architecture, data governance and rollout planning must support the whole university.

### Product outcomes

1. Students can reliably understand their academic and campus priorities.
2. New students can orient themselves and find verified campus information.
3. Official information is distinguishable from student-generated content.
4. Academic schedules and learning resources are relevant to a student's actual programme and level.
5. Students can discover peers, communities, services and opportunities safely.
6. Authorised staff can perform scoped responsibilities without seeing or changing unrelated records.
7. University-wide services remain usable on mobile devices and constrained networks.

### Product principles

- Solve a real university problem before adding a feature.
- Design for the whole university; do not hard-code the first pilot as the product boundary.
- Treat academic and institutional data as governed records, not user-entered decoration.
- Enforce all permissions on the server; client-side hiding is not authorisation.
- Never present sample, stale or unverified content as official or live.
- Prefer low-bandwidth, mobile-first workflows with accessible alternatives.
- Keep unfinished work visible in the improvement register; do not create dead controls.
- Preserve existing working architecture and contracts. Extend in coherent modules rather than rewriting without evidence.
- A screen rendering successfully is not proof that its feature is complete.
- Do not claim university endorsement or official integration without confirmation.

## 2. Users, roles and authority

The platform must distinguish product personas from actual authority. A role name alone does not grant unlimited access.

| Persona | Intended use | Authority boundary |
|---|---|---|
| Student | Academic dashboard, timetable, learning, announcements, profile, messages, communities and campus services | Own account and records; public content; memberships and academic scope allowed by policy |
| Lecturer | Course communication, learning resources and approved academic updates | Assigned courses/groups and explicitly delegated functions |
| Level Coordinator | Review student academic progression and exceptional registration cases | Assigned department/programme/level only, subject to formally delegated authority |
| HOD | Department-level academic coordination, timetable and departmental publishing | Authenticated department; faculty attribution must be derived or validated server-side |
| Dean | Faculty-level oversight and faculty-scoped administration | Own faculty only |
| Student organisation officer | Approved club/community operations | Approved organisation and its members |
| Central university publisher/administrator | Institution-wide notices and authorised university operations | Explicitly granted central authority |
| Platform owner/operator | Platform configuration, technical security and service governance | Platform operations; does not automatically imply authority over academic decisions |

Staff identity proofing, approval, role assignment and revocation require an explicit institutional policy. An email OTP proves control of an email address; it does not prove employment or entitlement to a privileged role.

## 3. Organisational and data model direction

Target institutional hierarchy:

`University → Faculty → Department → Programme → Curriculum Version → Level/Semester → Course Offering`

Students are linked to their verified academic identity and applicable programme/curriculum. Academic results, course attempts, carryovers, deferments and registrations must preserve historical context. Do not infer a student's complete academic record from a single computed current-level field.

The current Faculty of Computing population snapshot is 416 across CS (114), IT (50), SE (75) and CSE (177), as supplied by the Faculty General Course Representative, who is also a FUASK Connect team member working on UI/UX design. It combines the general faculty Course Rep population with Direct Entry and transfer students. This is a dated, representative-supplied aggregate—not a Registry-certified or live count—and has no separate admission-category subtotals. See [Faculty of Computing Population Baseline](FACULTY_OF_COMPUTING_POPULATION_BASELINE.md); do not hard-code it as live enrolment data.

Shared platform capabilities should be reusable across faculties:

- Identity, account lifecycle and role/scope authorisation.
- University directory and verified organisational catalogue.
- Search with permission-aware results.
- Announcements and institutional publishing.
- Notifications, preferences and delivery state.
- Messaging, blocks and reports.
- Upload/media controls.
- Audit, moderation, support and service status.

Faculty and department spaces should reuse these capabilities with server-enforced scopes.

## 4. Product modules and release sequence

### Foundation — required across all phases

- Canonical university organisation data and identifiers.
- Student/staff identity lifecycle and secure authentication.
- Server-side role/resource authorisation and audit.
- Consistent loading, empty, error, offline, unavailable and denied states.
- Reliable startup, readiness, observability, backup and release process.
- Privacy, accessibility, abuse prevention and low-bandwidth behaviour.

### Phase 1 — daily student utility

| Module | User problem | Required first useful release | Acceptance evidence |
|---|---|---|---|
| Student dashboard / Campus Pulse | Students must visit multiple places to understand current priorities | Personalised overview with real announcements, today's classes, next exam and relevant activity; clear source and freshness | Data matches authenticated student scope; independent module failures are visible; refresh and empty/error states work |
| Verified announcements | Important information is fragmented and authenticity is unclear | Published notices with authorised issuer, audience scope, timestamps, expiry and clear action | Publisher permissions and audience filtering tested across roles and faculties; withdrawn/expired content is handled |
| Timetable and examination intelligence | Students can miss schedule changes or struggle to find relevant schedules | Student timetable and exam view, update time, clear date/venue and meaningful change information | Department/level scoping, date/time validation, conflict checks and change visibility tested |
| Learning Hub | Course materials are difficult to discover and organise | General and approved cohort resources, uploader/metadata, safe upload/download and useful filters | Membership and upload permissions tested; unsupported/oversized files rejected; loading/empty/error states work |
| Notification/activity inbox | Important events are lost in push-only delivery | Persistent inbox, unread state, meaningful priority, safe destination and preference foundation | Recipient isolation, idempotent event delivery, read state, retries and staging delivery tested |

Phase 1 is not complete merely because each screen exists. These modules must share accurate identity, academic scope and reliable data.

### Phase 2 — campus participation and discovery

| Module | User problem | Required capability |
|---|---|---|
| Campus guide and new-student hub | New students cannot easily find offices, facilities, lecture halls or first steps | Verified searchable campus directory, orientation checklist, contacts and list-first low-data mode |
| Student directory and discovery | Students cannot find relevant peers or academic contacts | Privacy-aware discovery, filters, profile visibility and connection lifecycle |
| Communities, clubs and societies | Students need governed spaces for cohorts and interests | Discovery, join/request flows, leadership roles, official-club approval, moderation and reporting |
| Marketplace and campus services | Students need a trusted way to discover goods and services | Listings, seller profile, photos, controlled media, enquiries, reporting and clear safety guidance |
| Lost and found | Lost property reports are fragmented | Item lifecycle, claims, contact privacy, expiry and resolution |
| Student support/helpdesk | Students do not know where to direct or track requests | Category, reference number, responsible office, status history, escalation and closure feedback |

### Phase 3 — academic progression and registration intelligence

The academic planner must be based on approved curriculum and official student records, not assumptions.

Baseline rules captured from product discussions:
- Preserve original course level/semester and curriculum version for every attempt.
- Carryover courses retain priority when their normal semester offering returns; otherwise show a truthful spilled-over/awaiting-offering state.
- A prerequisite must be passed before its dependent course is eligible; do not silently allow concurrent prerequisite registration under the current baseline.
- Distinguish Passed, Failed, Incomplete, Absent, Deferred, Withdrawn, Exempted and approved transferred credit.
- Electives are chosen by the student from approved programme/semester options, then validated for prerequisite, offering, timetable and unit constraints.
- Standard credit ceiling is 24 units in the current design baseline. If compulsory and eligible carryovers exceed the limit, flag the overload and refer it; never silently discard a compulsory course.
- Preserve deferment/resumption records and the original curriculum where applicable. Curriculum equivalency changes require authorised academic approval.
- Normal registration should proceed after system validation and student confirmation; exceptional cases go to the authorised coordinator.
- Until an authorised portal integration exists, a student-uploaded official registration slip can be compared against the proposed plan. Do not claim direct portal integration.

Required domain entities include course catalogue, programme curriculum/version, semester offering, prerequisite, course attempt/result, student academic plan, registration submission and approval/exception record. Current backend inventory does not yet show these models or routes.

## 5. Repository-grounded implementation map

This inventory reflects the repository `main` branches inspected on 2026-12-25. It is a source inventory, not proof of runtime health or feature completion.

### Frontend routes observed

| Route | Product area | Baseline status | Required audit focus |
|---|---|---|---|
| `app/landing.tsx` | Public entry | Audit required | Responsive layout, public claims, install/sign-in paths, metadata and accessibility |
| `app/get-started.tsx` | Onboarding | Partial | Staff action currently indicates coming soon; full new-student onboarding and identity verification |
| `app/register.tsx` | Student registration | Audit required | Faculty/department/catalogue validity, matric generation, OTP and duplicate-account recovery |
| `app/login.tsx` | Authentication | Audit required | Session persistence, errors, native/web parity and revocation |
| `app/verify.tsx` | OTP | Audit required | Expiry, resend, throttling, contrast and provider failures |
| `app/forgot-password.tsx` | Account recovery | Audit required | Enumeration resistance, expiry, recovery and session invalidation |
| `app/(tabs)/home.tsx` | Campus Pulse | Partial / audit required | Feed scope, real academic data, announcements, classes, exams, activity, module failures and freshness |
| `app/(tabs)/learn.tsx` | Learning Hub | Partial / audit required | Material scope, group membership, file safety, discovery and resource lifecycle |
| `app/(tabs)/clubs.tsx` | Communities | Partial / audit required | Discovery, membership, private/public state, leadership, moderation and empty/error states |
| `app/(tabs)/market.tsx` | Marketplace | Partial / audit required | Listing lifecycle, media, seller ownership, verification, enquiries and reporting |
| `app/(tabs)/profile.tsx` | Profile/settings | Partial | Profile editing, academic identity, settings destinations, privacy/security and About navigation |
| `app/timetable.tsx` | Student timetable | Audit required | Academic term, department/level, exam data, change freshness and offline use |
| `app/hod/timetable.tsx` | HOD academic operations | Audit required | Server-owned scope, validation, conflicts, publication and revision history |
| `app/messages/index.tsx` | Messaging inbox | Audit required | Conversation lifecycle, blocking, delivery/read state and privacy |
| `app/messages/[userId].tsx` | Message conversation | Audit required | Send/retry, key trust, duplicate prevention, device changes and reporting |
| `app/lostfound.tsx` | Lost and found | Audit required | Create/claim/resolve lifecycle, contact privacy and moderation |
| `app/admin/index.tsx` | Admin command centre | Audit required | Role separation, scope, audit and safe actions |
| `app/admin/students.tsx` | Student management | Audit required | Least privilege, search, account status, audit and data minimisation |
| `app/about.tsx`, `app/privacy.tsx`, `app/terms.tsx` | Public information and policies | Audit required | Truthful security claims, policy owner, effective dates, contacts and public access |
| `app/notifications.tsx` | Notification centre | Not on inspected main; draft PR #33 | Review draft integration, inbox state, refresh and safe routing before counting as shipped |

Other observed frontend infrastructure includes Expo Router layouts, theme context, API configuration, auth/storage utilities, crypto utilities, remote image handling, side menu and PWA support. These shared components require separate dependency and security review.

### Backend routes and models observed

| Backend area | Observed implementation | Main gap / audit focus |
|---|---|---|
| Authentication | `routes/auth.js`, `models/User.js` | OTP/session lifecycle, staff proofing, account status, device sessions and profile data |
| Administration | `routes/admin.js`, `models/AuditLog.js` | Role/scope matrix, audit completeness, destructive action controls |
| Announcements | `routes/announcements.js`, `models/Announcement.js` | Issuer authority, audience filtering, approvals, revision/withdrawal and transactional event creation |
| Groups | `routes/groups.js`, `models/Group.js`, `models/GroupMembership.js` | Club governance, private access, assignment source scope and bounded group generation |
| Social | `routes/social.js`, `models/Follow.js`, `models/Block.js` | Connection semantics, block enforcement and privacy |
| Posts | `routes/posts.js`, `models/Post.js`, `models/Comment.js` | Feed scope, abuse controls, media and moderation |
| Materials | `routes/materials.js`, `models/Material.js` | Upload validation, cohort membership, ownership and safe access |
| Messages | `routes/messages.js`, `routes/message-directory.js`, `models/Message.js` | Key authenticity, block semantics, delivery state and device lifecycle |
| Student directory | `routes/student-directory.js` | Field-level privacy and role-specific visibility |
| Marketplace | `routes/marketplace.js`, `models/Business.js` | Seller lifecycle, ownership, verification, enquiries and reporting |
| Lost and found | `routes/lostfound.js`, `models/LostFoundItem.js` | Claims, contact privacy, expiry and moderation |
| Timetable/exams | `routes/timetable.js`, `routes/timetable-admin.js`, `models/Timetable.js`, `models/ExamSchedule.js`, `models/TimetableDocument.js` | Term model, conflict validation, change history and publisher scope |
| Cross-cutting | Auth middleware, upload middleware, sanitisation, audit, push and academic-session utilities | Centralised policy, observability, backup/recovery, job lifecycle and consistent error contracts |

The inspected backend `server.js` invokes `connectDB()` and starts listening without awaiting database readiness. This is a verified source-level concern requiring a startup/readiness fix and tests. Do not assume the database is ready because the HTTP process has started.

## 6. Cross-cutting risks and known findings

These findings require verification or remediation; open pull requests are not completed fixes.

1. **Staff provisioning:** staff email verification is not employment verification. Define institutional approval and revocation.
2. **Role/scope enforcement:** test every role against own scope, adjacent scope and unrelated scope. Never accept authority solely from request-body faculty/department fields.
3. **Messaging security:** NaCl encryption does not by itself establish authenticated key identity, safe key rotation/recovery or protection from compromised clients. Review key fingerprints/directory trust and web storage/XSS exposure before making E2EE guarantees.
4. **Student privacy:** minimise directory fields; define which fields students, staff and administrators may see.
5. **Club governance:** distinguish student-created communities from officially affiliated university organisations.
6. **Notification delivery:** a persistent inbox and push delivery have different reliability semantics. Require idempotency, retries, multi-device registration, preferences, monitoring and failure replay.
7. **Publishing consistency:** publishing a notice and queuing its notifications must not leave silent partial success. Review transactional/outbox guarantees.
8. **Academic data:** the current user-level calculation is not a curriculum engine. Build versioned academic records before registration planning.
9. **Server readiness:** await database connection before reporting readiness; define graceful shutdown and liveness/readiness separately.
10. **Media safety:** enforce type, size, ownership and access at the server; consider metadata, abuse and retention.
11. **Public/private boundary:** keep authenticated student content out of public search indexes and public sitemaps.
12. **Operational recovery:** document backups and prove restoration; define incident, monitoring and rollback procedures.

## 7. Acceptance standard and definition of done

Every module must have a documented user journey and acceptance tests covering, where relevant:

- Correct authenticated user and academic scope.
- Success, validation failure, loading, empty, server error, offline/timeout and permission-denied states.
- Duplicate requests, retries, refresh and stale data.
- Mobile narrow viewport, wider viewport, keyboard/screen-reader support and text scaling.
- Privacy, data minimisation, safe navigation and server-side authorisation.
- Automated tests plus manual verification in a named target environment.
- Release/rollback evidence and a change to the improvement register.

A feature is **Complete** only when the end-to-end acceptance criteria are met and verified in its intended environment. A route, component, model, PR, passing unit test or attractive screen alone is insufficient.

## 8. Implementation matrix operating template

Use this template for each screen or API module during the detailed audit:

| Field | Required record |
|---|---|
| Tracking ID | Stable UI/API/SEC/PH identifier |
| Route / module | Exact frontend route and backend endpoint/model |
| Persona | Student, lecturer, coordinator, HOD, Dean, central admin, platform operator |
| Problem | Specific campus task or failure being solved |
| Journey | Trigger → steps → outcome → recovery |
| Current state | Main-branch evidence; separately identify unmerged PR work |
| Missing behaviour | Concrete gaps; no generic “improve UI” |
| Data dependencies | Models, authoritative catalogue and external systems |
| Authority | Role, resource scope and server-side rule |
| UX states | Loading, empty, success, validation, error, offline, denied |
| Security/privacy | Abuse, privacy, retention, upload and audit considerations |
| Acceptance tests | Observable pass/fail criteria |
| Release | Foundation, Phase 1, Phase 2, Phase 3 or continuous |
| Priority | P0 blocker, P1 release-critical, P2 important, P3 later |
| Evidence | Test run, review, staging observation and register update |

## 9. Immediate audit sequence

1. Identity and authorisation foundation: registration, OTP, login, auth storage, middleware and staff provisioning.
2. Phase 1 dashboard: trace every displayed item to its API, scope and failure state.
3. Announcements: verify issuer permissions, audience targeting, lifecycle and notification coupling.
4. Timetable/exams: verify student and HOD journeys, data integrity and update behaviour.
5. Learning Hub: verify file upload/download and group membership boundaries.
6. Notification inbox: review frontend/backend draft PRs as one end-to-end feature, including retry and operational controls.
7. Continue with profile, messages, communities, marketplace, lost-and-found, admin and public information.
8. Add campus guide, student support and registration planner as planned modules with explicit placeholders and acceptance criteria.

## 10. Change control

- This blueprint describes intended product behaviour; it does not assert that unimplemented functionality exists.
- Existing working routes and API contracts must be preserved unless a reviewed migration is necessary.
- Update the university-wide improvement register whenever a finding, decision, PR status or acceptance result changes.
- Record unresolved institutional policy questions instead of inventing answers.
- Do not merge or deploy without explicit release approval.


---

## Release status and next delivery gates — 26 December 2026

The production programme is now being delivered incrementally from the current frontend/backend `main` baselines. The following Phase 1 surfaces have been merged: Campus Pulse, verified announcement infrastructure, timetable error states, Learning Hub session/error handling and the persistent in-app notification inbox. HOD timetable management and Dean-scoped actions are also present.

The notification inbox is an in-app system, not a push-notification service. Its backend uses a MongoDB outbox and an API-process worker. It still requires authoritative cohort assignments, enqueue-failure reconciliation, queue monitoring and human device testing.

Registration now supports only confirmed matriculation patterns. Transfer format remains intentionally unavailable until Registry confirmation. The current implementation validates syntax and admission category; it does not establish a student's legal identity. Registry-backed account claiming and controlled manual review remain a separate, approval-gated capability.

The release process has a staging-only k6 baseline and a tester validation matrix. No load test has been run, so there are no approved throughput, latency or capacity claims. Health and readiness endpoints are deployed, but Render's configured health-check path has not been changed.

The next architectural gates are: (1) authoritative academic cohort/curriculum data, (2) browser session and CSRF design, (3) notification recovery and observability, (4) audited messaging protocol/device-key lifecycle, and (5) a server-side super-admin role and scope model. Do not implement these by merging stale stacked branches or by trusting client-supplied role, faculty or department values.


### Production deployment evidence — 26 December 2026

- Render production service `fuask-connect-backend` is live on backend main `8b18a6dab4df3775d772adb66a9a446e1eeaff3e` (deployment `dep-dcnve815efls73e83e90`). This includes the notification, admission-format, OTP privacy, health-probe and HOD-scope runtime changes.
- Vercel runtime deployment `dpl_wG4WDnG6szwMgfyD6uJLcfznUdp1` for frontend commit `5ea075a1fd02cc97af2b9ebd43fdfa5bfa5f7233` reached `READY`. The later frontend main commit `04aab17346edb6c18aba7470db98ff829dc0f821` contains documentation-only changes and its Vercel build was still `BUILDING` at this audit.
- Smoke checks: production homepage and `/register` returned HTTP 200; unauthenticated `/notifications` redirected to login; `/health/live` and `/health/ready` returned HTTP 200; unauthenticated `/api/notifications` returned HTTP 401.
- The Render health-check path has not been changed; the new readiness endpoint is available and verified, but Render service configuration still needs an explicit update and subsequent deployment check.
