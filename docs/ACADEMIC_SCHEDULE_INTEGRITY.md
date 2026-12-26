# Academic Schedule Integrity — Session, Semester and Safe Migration Design

**Status:** Architecture proposal; policy and data-source validation required before backend implementation.  
**Scope:** University-wide timetable entries, examination schedules and official timetable documents.  
**Repository baseline:** Backend `main` source inspected 2026-12-26.  
**Related register item:** API-030.

## 1. Problem confirmed in source

The current backend stores:

- `Timetable`: `deptCode`, `facultyCode`, `level`, course, weekday and time.
- `ExamSchedule`: `deptCode`, `facultyCode`, `level`, course, exam date and time.
- `TimetableDocument`: `deptCode`, `facultyCode`, `level`, file URL and uploader.

None carries an academic-session or semester reference.

Student reads in `routes/timetable.js` filter class and exam data by the authenticated student's department and computed `req.user.level`. The official PDF lookup uses the same department/level pair. The HOD overview reads all schedule records for the department without session/semester separation.

The PDF schema has a unique index on department + level, and uploads use `findOneAndUpdate` with upsert. This replaces the previous document record rather than preserving a historical version.

The current `utils/academicSession.js` derives the session year from a fixed September start month. That helper is not an authoritative academic-calendar record and cannot establish which semester or approved schedule is current.

## 2. Desired data model

Use an institutionally governed calendar, with stable IDs rather than free-text session labels.

### AcademicSession

Suggested fields:

- `code`: stable code, e.g. an approved session identifier.
- `label`: display label supplied/approved by the institution.
- `startsAt`, `endsAt`: approved date range.
- `status`: `draft | published | active | archived`.
- `timezone`: institution-approved timezone, expected to be Africa/Lagos only after confirmation.
- `sourceReference`: official calendar/document reference.
- `approvedBy`, `approvedAt`: authorised approver and audit timestamp.
- `createdBy`, timestamps.

Do not hard-code a September start date or assume the session changes automatically on a particular date. A session becomes active only through an authorised calendar action.

### AcademicSemester

Suggested fields:

- `academicSessionId`: required reference to AcademicSession.
- `sequence`: stable order within the session.
- `code`, `label`: approved identifier and display name.
- `startsAt`, `endsAt`: approved semester dates.
- `status`: `draft | published | active | closed | archived`.
- approval/source/audit metadata.

Use a compound uniqueness rule for session + semester sequence/code. Do not assume semester names or number of semesters until the approved calendar confirms them.

### Schedule ownership

Add nullable references during migration, then require them for new published schedule records:

- `academicSessionId`
- `semesterId`

Apply them to Timetable, ExamSchedule and TimetableDocument. Validate on the server that the semester belongs to the supplied session and that the session/semester is eligible for the requested operation.

The schedule's department and faculty must continue to be derived from the authenticated HOD's canonical scope. Never trust client-supplied faculty or department attribution.

### Student academic placement

Do not treat the current `User.level` virtual, calculated only from enrollment year and the current calendar year, as a complete academic placement record.

Introduce a separately governed placement/progression record when authoritative data is available. It should identify the student's programme, department, level, effective session/semester, curriculum version where applicable, and approved status. Preserve effective dates and prior placements for deferment, resumption, progression corrections and programme changes.

Until this source exists, the existing computed level may remain a clearly identified legacy fallback; it must not be used to infer historical academic progression or to override an approved placement.

## 3. Document versioning

Official timetable PDFs must not be destructively overwritten.

Replace the one-record-per-department/level model with versioned document records. Suggested fields:

- department, faculty and level;
- academic session and semester;
- file URL/storage key and verified file metadata;
- `status`: `draft | published | superseded | withdrawn`;
- `supersedesDocumentId` or an explicit version sequence;
- uploader, publisher/approver, upload and publication timestamps;
- source/approval reference and audit history.

A new published document supersedes the prior published version for the same department, level, session and semester. The previous record remains available to authorised staff/audit, while student reads return only the current published version for the selected academic period.

Do not delete old cloud objects until a separate retention policy authorises it.

## 4. Read and write contract

### Student reads

Resolve the applicable academic period on the server from the approved calendar and the student's authorised placement. Query with all relevant dimensions:

`department + level/placement + academicSession + semester + publication state`

Return response metadata identifying the session/semester label and the schedule's last-updated/published timestamp. Do not combine records from different sessions or semesters.

If no active academic period or placement is configured, return an explicit unavailable/unconfigured state. Do not silently fall back to records from a previous session and label them current.

### HOD operations

HOD timetable management must:

- derive department/faculty scope from the authenticated account;
- explicitly select an authorised session and semester for create/edit/publish;
- validate the session-semester relationship and schedule dates;
- show the selected academic period in the management screen;
- distinguish draft, published, superseded and withdrawn records;
- retain revision history and actor attribution.

HODs should not be able to create or edit records for unrelated departments or activate the university calendar.

### Compatibility

Keep current endpoint paths where practical. Introduce explicit period fields in request/response contracts in a versioned or backward-compatible sequence.

Do not make old clients silently create records in an inferred session. During the transition, the server may continue to read legacy records only as explicitly labelled unassigned legacy data for authorised review; it must not present them as the active official schedule.

## 5. Safe migration plan

1. **Inventory only:** count and export identifiers for all timetable entries, exam records and timetable documents, grouped by department, level, creation/update date and uploader. Do not modify production records.
2. **Schema expansion:** add nullable session/semester references and non-destructive indexes. Existing documents remain intact.
3. **Calendar setup:** create approved session and semester records from an authoritative university calendar, with approver/source evidence.
4. **Legacy classification:** mark records without verified period ownership as `legacy_unassigned` (or equivalent). Do not infer ownership from `createdAt`, exam date, file name, or the current September helper.
5. **Human-reviewed mapping:** provide an authorised review workflow/report for HOD and the designated central academic office to assign each legacy record to a session/semester using source evidence. Record who mapped it, when, and why.
6. **Dual-read observation:** compare legacy and period-aware query results in a non-production/staging environment. Do not mix them in student responses.
7. **Period-aware writes:** require explicit valid period references for all new records once the approved calendar is configured.
8. **Period-aware reads:** switch student and HOD views to the approved period context only after migration coverage and acceptance checks pass.
9. **Constraint tightening:** after all required records are mapped or explicitly archived, make session/semester references mandatory for new published records and enforce indexes/validation.
10. **Rollback:** retain old fields, source snapshots and migration reports. Roll back application reads/writes without deleting or rewriting historical records.

No bulk backfill or destructive migration should run against production as part of the first implementation PR.

## 6. Index direction

Review query plans before finalising indexes. Likely compound indexes:

- Timetable: `{ deptCode, level, academicSessionId, semesterId, dayOfWeek, startTime }`
- ExamSchedule: `{ deptCode, level, academicSessionId, semesterId, examDate }`
- TimetableDocument: `{ deptCode, level, academicSessionId, semesterId, status, updatedAt }`

Avoid a uniqueness constraint on class timetable rows unless the institution defines a reliable natural key. Document version uniqueness should be designed around version/status semantics, not a destructive upsert.

## 7. Acceptance tests

### Calendar and authority
- A semester cannot reference a different/nonexistent session.
- Only authorised central academic roles can create/publish/activate/close calendar periods.
- A HOD cannot publish for another department or activate the institutional calendar.
- Invalid, overlapping or out-of-range periods are rejected according to approved calendar policy.

### Student scope and freshness
- A student sees only the schedule for their authorised department, placement/level and selected active semester.
- Prior-session classes and exams never appear as current.
- A student with an approved placement differing from the simple enrollment-year calculation receives the approved placement.
- Missing calendar/placement data produces an explicit unavailable state, not a false empty schedule.
- Empty, error, offline and stale-cache states remain distinct.

### Legacy and migration
- Existing records remain readable and unchanged before mapping.
- Unmapped legacy records are never silently labelled current.
- Each mapped record has an actor, timestamp and evidence/reason.
- Migration is idempotent and produces before/after counts.
- Rollback preserves original records and documents.

### Document history
- Uploading a replacement creates a new version and preserves the prior one.
- Students see only the currently published document for the selected period.
- Withdrawn/superseded versions are not returned as current.
- Cross-department and cross-session document access is denied.

### Regression
- Existing timetable create/read/delete and HOD management workflows remain covered.
- All old clients have a defined response/upgrade path.
- Test session transitions, semester transitions, resumption/placement corrections and concurrent publication.

## 8. Public-source evidence checked (2026-12-26)

The official FUASK website publishes a notice titled **Notice of Resumption for Returning Students — 2026/2027 Academic Session**. It states that the session for returning students commenced on Saturday, 5 September 2026. This establishes a published resumption date, but it does not provide the complete 2026/2027 semester calendar, semester boundaries, faculty-specific exceptions, or the authority workflow for schedule publication.

The official academic-calendar page currently indexed by the university website exposes a 2025/2026 first-semester calendar. It is useful historical evidence of a semester-based calendar, but it must not be copied forward as the 2026/2027 calendar. The live calendar page could not be opened during this review, so the indexed 2025/2026 content is not treated as a current authoritative calendar.

Consequently, public evidence does not yet resolve the session/semester dates or governance questions below. The 5 September 2026 resumption date must not be treated as a substitute for the full approved calendar or used to auto-map existing timetable records.

## 9. Decisions required before implementation

The following must be confirmed from an authorised FUAS academic calendar/policy source:

1. Is the academic session and semester calendar institution-wide, or can faculties/programmes operate different calendars?
2. What are the approved session start/end dates and semester names/count/dates?
3. Who is authorised to create, approve, publish, activate and close academic periods?
4. Who is the authoritative source for a student's current level/placement, especially after deferment, resumption or progression correction?
5. Should HODs publish future-session schedules before that session becomes active, and what approval is required?
6. What retention/access policy applies to superseded official timetable PDFs?

Until answered, these remain configurable policy decisions; do not encode assumptions.

## 10. Delivery boundary

This document is a design and migration plan only. It does not change schemas, production records, API behaviour, timetable publication or the university calendar. Implementation should be split into reviewed backend schema/API work, admin calendar/placement workflows, frontend period selection/metadata, and a separately approved migration.


**Public references reviewed:** [FUASK returning-student resumption notice for 2026/2027](https://fuask.edu.ng/news-details.php?slug=notice-of-resumption-for-returning-students-2026-2027-academic-session); [FUASK academic calendar page](https://fuask.edu.ng/calendar.php). The resumption notice states 5 September 2026; the indexed calendar page surfaced 2025/2026 first-semester dates only during this review.
