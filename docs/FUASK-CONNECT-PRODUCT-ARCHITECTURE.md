# FUASK Connect — Product Architecture and Requirements

**Status:** Product direction and implementation baseline; not a production approval.  
**Repository branch:** `security/browser-session-key-hardening`  
**Scope:** Student experience, messaging, campus services, academic ecosystem, institutional operations, AI assistance, trust and security.

## 1. Product definition

FUASK Connect is the university's digital operating network: a trusted, role-aware platform that connects people, verified information and institutional processes. Messaging is a core capability, but the product is not a messaging clone or an AI chatbot.

**Product promise:** help each member of the university community understand what matters, reach the right people, complete legitimate tasks and follow their outcomes.

The product must be useful when AI is unavailable. Core records, messages, notices, workflows, schedules and permissions must be deterministic application capabilities.

## 2. Product principles

1. **Institution-first, user-centred:** reflect real university structures and processes without making navigation bureaucratic.
2. **Verified information:** distinguish official institutional content from peer/community content; show issuer, audience, publication time and update status.
3. **Action over noise:** convert eligible conversations and notices into tasks, requests, registrations or decisions with explicit ownership and status.
4. **Privacy by design:** management analytics must not expose private message content; access is purpose-limited and audited.
5. **Least privilege:** roles and scope are enforced by the backend, not trusted from client-side UI.
6. **Accessible and resilient:** usable on modest mobile devices and unreliable networks; provide clear loading, empty, error and retry states.
7. **Evidence-led delivery:** do not display fabricated metrics, academic records, official notices or success states.
8. **AI as an assistive layer:** cite approved sources, expose uncertainty, require confirmation for consequential actions and never invent institutional facts.

## 3. Audiences and workspaces

| Audience | Primary needs | Workspace |
|---|---|---|
| Student | Schedule, notices, learning, community, messaging, requests and opportunities | Personal student command centre |
| Lecturer / academic staff | Course communication, learning resources, notices and academic coordination | Teaching and course workspace |
| Department / faculty officer | Scoped announcements, requests, events and departmental coordination | Department/faculty operations |
| Student organisation leader | Membership, events, announcements and moderation | Club and society workspace |
| Support/service office | Receive, assign, respond to and resolve requests | Service queue |
| University management | Aggregated service performance, institutional communication and trends | Restricted institutional dashboard |
| Platform security/admin team | Access governance, abuse reports, security events and audit | Restricted trust and security console |

A person may hold multiple authorised roles. A student role must not be silently replaced by an elevated role. Every privileged action must be checked server-side and logged.

## 4. Product capability map

### 4.1 Personal university command centre

- Personalised greeting and institutional identity.
- Today's classes and upcoming exams from authoritative records.
- Official notices targeted to the user's audience.
- Pending requests and their current status.
- Upcoming events and relevant opportunities.
- Shortcuts to messages, course spaces, services and learning.
- Clear source and freshness indicators for institutional data.

**Acceptance:** every card is backed by an authenticated API or explicitly labelled unavailable/empty; no demo data is presented as live data.

### 4.2 Communication and communities

- One-to-one and group conversations.
- Course, department, faculty and campus channels.
- Replies/threads, reactions, message search and pinned content.
- Document and image sharing with type/size validation and malware scanning strategy.
- Voice notes and calls only after permissions, abuse controls and delivery reliability are designed.
- Official broadcast channels with verified issuer identity.
- Block, mute, report, moderation and rate-limiting controls.
- Delivery/read state only where technically supported and user-configurable.

**Messaging security requirements:**
- One canonical account- and device-scoped key lifecycle; no parallel legacy key generator.
- Browser messaging remains disabled until a reviewed browser cryptographic storage implementation is complete.
- No raw private keys in localStorage or sessionStorage.
- Authenticated peer identity verification and visible key-change warnings before claiming verified end-to-end encryption.
- Recovery must preserve existing key material and history; no silent key replacement.
- Device enrolment/revocation and multi-device envelope changes must be race-safe and audited.
- Message metadata visibility, retention and deletion behaviour must be documented.
- Protocol design and implementation require independent cryptographic review and staging tests before production enablement.

### 4.3 Campus services and workflow engine

- Configurable service catalogue (e.g. facilities, ICT support, student support and administrative enquiries).
- Structured request form with category, description and optional evidence.
- Reference number, submission timestamp, assigned office, status and response history.
- Assignment, escalation, due dates and resolution reason.
- User acknowledgement and feedback.
- Audited transitions; only authorised staff may change workflow state.

**Acceptance:** a request can be submitted once, safely retried without duplicate creation, tracked by its owner and resolved by an authorised office. Status history is immutable or append-only.

### 4.4 Academic and career ecosystem

- Course spaces and lecturer-approved learning resources.
- Timetable and examination information from authoritative sources.
- Event calendar and registration.
- Scholarships, internships, competitions and career opportunities with source and expiry.
- Mentorship and student project showcases.
- Marketplace/community listings with reporting and moderation.

Academic marks, fees, payment status and official student records must only be displayed when an authorised institutional integration provides them. Never infer them from messages or user claims.

### 4.5 Institutional intelligence

- Aggregate request volumes, age, category and resolution performance.
- Announcement delivery/acknowledgement metrics.
- Event registration and attendance summaries.
- Community activity metrics with privacy thresholds.
- Moderation and security incident summaries for authorised personnel.
- Exportable reports with date range, scope and data provenance.

**Privacy boundary:** ordinary management dashboards do not provide private chat content, private contact graphs or individual behavioural surveillance. Any exceptional access must have a documented lawful purpose, explicit policy, narrow authorisation and an audit trail.

### 4.6 AI campus assistant

- Retrieval from approved university policies, handbooks, notices and connected records.
- Source citations, document date and freshness indicator.
- Answers scoped to the signed-in user's permissions.
- Search and navigation assistance.
- Optional summaries of user-selected conversations or documents.
- Drafting assistance for notices and service responses.
- Proposed workflow actions presented for confirmation before submission.

**Prohibited behaviour:** inventing dates, fees, results, approvals or policy; claiming an action succeeded before the backend confirms it; making disciplinary, academic or financial decisions; bypassing access controls; or exposing another user's data.

## 5. Navigation and information architecture

Proposed primary navigation:

1. **Home** — personal command centre and relevant campus feed.
2. **Messages** — direct conversations, groups and official channels.
3. **Campus** — communities, departments, clubs, events and announcements.
4. **Services** — service catalogue, requests and request tracking.
5. **Profile** — identity, preferences, devices, privacy and security.

Learning and marketplace can be accessible from Campus or as dedicated destinations if usage evidence justifies a persistent tab. Management, staff and support workspaces should be role-gated routes, not visible to unauthorised users.

## 6. Architecture boundaries

- **Mobile/web client:** presentation, local interaction state, input validation and secure platform integration. Client-side role checks are for presentation only.
- **API/backend:** authoritative authentication, authorisation, validation, rate limits, workflow transitions and business rules.
- **Data layer:** scoped records, indexes, transactions where invariants require them, retention and backup policy.
- **Object storage:** private media by default, short-lived authorised access, upload validation and malware scanning.
- **Notification service:** push/email delivery with minimal sensitive payloads; delivery is not proof of reading.
- **AI retrieval service:** approved-source ingestion, permission-filtered retrieval, citations, prompt-injection resistance and audit of consequential actions.
- **Observability:** structured logs, metrics and traces with secrets and message content excluded by default.

Use explicit API contracts and versioned schemas. Avoid direct client access to privileged database operations. All consequential mutations must be authorised and auditable.

## 7. Trust, safety and security baseline

- Secure session handling, CSRF protection where cookie sessions are used, token/session revocation and safe logout.
- Server-side role and resource-scope enforcement on every privileged endpoint.
- Object-level authorisation to prevent IDOR/BOLA.
- Input validation, output encoding, rate limits and abuse controls.
- Secure file upload and private media access.
- Device/session management and auditable account recovery.
- Encryption in transit and appropriate encryption at rest.
- Documented key management and cryptographic threat model.
- Security event monitoring, incident response and vulnerability disclosure process.
- Dependency and secret scanning in CI.
- Privacy notice, retention schedule, deletion/export procedures and consent where required.
- Accessibility and secure defaults.

Do not use claims such as "unhackable", "fully secure" or "quantum-safe" without independently verifiable evidence.

## 8. Delivery phases and release gates

### Phase 0 — consolidate foundations
- Remove duplicate/legacy messaging key registration paths.
- Complete browser session and native auth regression tests.
- Complete legacy-key migration and lost-device recovery design.
- Establish source-of-truth APIs and error/empty/loading patterns.
- Document data classification, retention and audit events.

**Gate:** no unsafe legacy key generation or silent migration; CI green; staging auth and messaging tests pass.

### Phase 1 — dependable communication
- Inbox previews, timestamps, unread state and robust search.
- Course/department spaces and official channel identity.
- Reporting, blocking, moderation and notification preferences.
- Verified identity/key-change UX and attachment threat model.

**Gate:** end-to-end tests, device tests, abuse controls and independent cryptographic review.

### Phase 2 — campus services
- Service catalogue, request submission, assignment, status history and escalation.
- Staff queue and scoped permissions.
- Notifications and operational reporting.

**Gate:** workflow integration tests, duplicate/retry tests, audit verification and role-scope tests.

### Phase 3 — academic and engagement ecosystem
- Events, learning resources, opportunities and club operations.
- Verified content provenance and moderation.

**Gate:** authoritative data sources, content ownership and accessibility review.

### Phase 4 — institutional intelligence and AI
- Aggregate management dashboards.
- Permission-aware retrieval assistant with citations.
- Human-confirmed workflow actions.

**Gate:** privacy review, retrieval evaluation, hallucination tests, prompt-injection tests and action authorisation tests.

## 9. Non-functional requirements and measurable outcomes

Set baselines before targets. Initial measurement candidates:

- API availability and latency by endpoint class.
- Message send success, delivery latency and retry rate.
- Request submission success and median/p95 resolution time.
- Official notice delivery and acknowledgement rate.
- Crash-free sessions and app startup time on supported low/mid-range devices.
- Accessibility defects and task completion rate.
- Security findings by severity and remediation time.
- AI answer citation coverage, groundedness and refusal correctness.

Do not display these as live dashboard metrics until telemetry is implemented, definitions are agreed and data quality is validated.

## 10. Current repository baseline — verified on this branch

- Primary tabs currently include Home, Learn, Clubs, Market and Profile.
- Home already combines a scoped community feed with dashboard intelligence for today's classes, next exam and announcements.
- The messaging implementation includes a native multi-device v2 envelope path and a separate legacy crypto module.
- The v2 design document explicitly states that production approval is blocked by key verification UX, context binding, independent cryptographic review, device recovery and staging tests.
- Browser end-to-end messaging is deliberately disabled pending a reviewed browser key-storage implementation.
- The Home screen's automatic call to the legacy `utils/crypto.ts` registration path has been removed. The legacy module remains in the repository and all remaining import/call sites still require a complete audit before retirement.
- V2 device registration now uses only `/messages/device-keys`; the account-wide `/messages/public-key` write is not part of the v2 registration path. The legacy endpoint remains read-only for migration detection and historical compatibility.
- The frontend security work is in a draft pull request. Coordinated backend changes are also draft; this document does not imply either has been merged or deployed.

## 11. Definition of done for every feature

A feature is not complete until it has:
1. Named user and permission scope.
2. Product requirement and user flow.
3. API/data contract and migration plan where applicable.
4. Loading, empty, error, retry and offline behaviour.
5. Server-side authorisation and abuse/security controls.
6. Unit and integration tests; end-to-end tests for critical journeys.
7. Accessibility and device-size checks.
8. Logging/metrics without unnecessary personal data.
9. Documentation and operational ownership.
10. Verified staging evidence and an explicit release decision.

## 12. Product success statement

FUASK Connect succeeds when students can reliably participate in university life, staff can coordinate and resolve legitimate work, and management can improve services using trustworthy aggregate evidence—without sacrificing privacy, security or institutional accountability.
