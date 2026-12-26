# Academic Registration Intelligence — Architecture and Policy Baseline

**Status:** Design baseline only. No registration functionality is implemented by this document.  
**Scope:** University-wide; supports all faculties, departments, programmes and levels.  
**Authority:** Academic rules must be loaded from approved FUAS regulations and authorised decisions. This document does not create or override university policy.

## 1. Purpose

Build a reliable academic planning and registration-assistance module that helps students and authorised academic officers detect omissions, over-registration, credit shortfalls, carryovers, prerequisite conflicts and correction needs before official registration is finalised.

FUASK Connect should initially complement the university's existing registration portal. It must not claim that a proposed plan is an official registration unless an authorised portal integration or verified reconciliation confirms it.

## 2. Verified starting point and current gap

A source inspection of the backend `User` model found student identity fields including matriculation number, faculty, department, enrollment year and programme duration. The student's current level is calculated as a virtual from enrollment year. The inspected backend model inventory does not contain a course catalogue, programme curriculum, academic transcript/course-attempt model, course-offering model or registration-plan model. The inspected route inventory likewise does not show an academic-record or course-registration workflow.

This means the existing computed `User.level` is not sufficient to determine academic eligibility or registration. It does not represent a student's verified progression, deferment, failed courses, curriculum version, credit exemptions, actual course attempts or course offerings. Do not build registration decisions from that virtual alone.

Before implementation, inspect the complete repository and obtain authorised source data for curricula, course units, semester offerings, results and registration policy. Existing portal data must be obtained through an approved API, export, official document or authorised staff workflow—not unauthorised scraping or access.

## 3. Core academic model

Use the following hierarchy, with stable identifiers and effective dates:

`University → Faculty → Department → Programme → Curriculum Version → Level → Semester`

A course is a catalogue item. A course offering is a specific approved instance of that course in an academic session and semester (or an authorised special offering). A student's academic history is a sequence of verified course attempts and decisions, not merely a list of course codes.

Keep separate:
- student's current academic level;
- course's original curriculum level and semester;
- current approved offering and its session/semester;
- curriculum version applicable to the student;
- course attempt/result state;
- registration state for the current plan.

Do not infer that a course is general, compulsory or elective from its title or code. Catalogue metadata must explicitly state course ownership, audience eligibility, category, credit units and programme applicability. General courses may be shared across faculties, with one course space and all eligible enrolled students.

## 4. Carryover and spilled-over course lifecycle

A carryover can remain outstanding over multiple semesters and levels. A 100-level first-semester course may still be outstanding for a student now in 200 or 300 level because the course may not be offered in the intervening semester.

Required behaviour:

1. Create or update an outstanding-course record only from a verified academic result or authorised academic decision.
2. Preserve the original course, curriculum version, level, semester, credit units, attempt/result and source evidence.
3. Check the approved course-offering catalogue for the student's current session and semester.
4. If the carryover has an eligible current offering, include it in the proposed plan with first registration priority, subject to prerequisites, capacity and approved rules.
5. If no eligible offering exists, retain it as **spilled over / outstanding**, show the next known approved offering if available, and keep it visible to the student and responsible academic officers.
6. A special offering can make it eligible only when an authorised academic officer has created/approved that offering under university policy.
7. Never mark an unavailable carryover as cleared, silently omit it from the student's outstanding obligations, or force it into a semester where it is not offered.
8. When the course is eventually passed, close the outstanding obligation against the verified attempt; retain the full history.

Suggested lifecycle states:
- `outstanding_unverified` — a possible issue exists but the result/source is not yet verified;
- `outstanding` — verified unresolved academic obligation;
- `eligible_current_offering` — approved offering exists and student may register;
- `registered` — included in a submitted/confirmed registration state as defined by integration status;
- `spilled_over` — still outstanding but no eligible offering is available now;
- `prerequisite_blocked` — offering exists but a rule blocks registration;
- `pending_academic_review` — evidence or policy decision is required;
- `cleared` — verified pass, exemption, transfer-credit decision or other authorised clearance;
- `cancelled_by_authorised_decision` — obligation removed only by a recorded authorised decision.

The system must distinguish a failed result from incomplete, absent, deferred, withdrawn, exempted, transferred-credit and pending results. An incomplete result must not automatically become a failure/carryover.

## 5. Dependency and curriculum rules

Support explicit rule types:
- prerequisite: must be passed before registration;
- corequisite: must be registered concurrently or already satisfied;
- recommended prerequisite: advisory only;
- anti-requisite: mutually exclusive credit/registration;
- programme requirement: required by the approved curriculum;
- level restriction: registration allowed only for specified student levels;
- equivalency/substitution: an authorised course may satisfy a curriculum requirement.

Rules must support AND/OR dependencies, minimum credit thresholds and effective curriculum versions. If a prerequisite is outstanding and not offered, dependent courses remain blocked unless a verified university rule or authorised exception allows concurrent registration. Do not infer exceptions.

When a student changes programme, defers, resumes or is affected by curriculum revision, preserve their prior curriculum and academic record. Apply equivalencies or a new curriculum only through a recorded authorised mapping/decision.

## 6. Registration planner sequence

Generate a **proposed plan**, never an official registration, in this order:

1. Verify student identity, programme, department, current academic status, session and applicable curriculum version.
2. Load verified academic history and all unresolved obligations from every previous level/semester.
3. Identify which carryovers have approved offerings in the target session/semester.
4. Put eligible available carryovers first; preserve unavailable ones as spilled-over obligations.
5. Evaluate prerequisites, corequisites, anti-requisites and equivalencies for all proposed courses.
6. Add approved compulsory courses for the student's current curriculum and semester.
7. Apply elective policy: no elective when none is required/offered; recommend eligible options when student choice is permitted; use assigned options only when department policy assigns them.
8. Calculate the exact credit total from catalogue units.
9. Apply the approved credit maximum and any authorised overload/exception rules.
10. Route conflicts, missing results, curriculum mismatches and policy exceptions to the responsible academic officer.
11. Present a clear explanation for every included, excluded, blocked or recommended course.
12. Require student review/confirmation, then reconcile with the official registration portal or authorised academic record source.

Do not silently drop carryovers or compulsory courses to fit a credit ceiling. If a combination exceeds the applicable limit, explain the conflict and route it for authorised resolution.

## 7. Credit validation

The user has supplied 24 credit units as the standard semester maximum and noted that course units may be 3, 2 or 1. Treat these as provisional business requirements pending confirmation from the current approved FUAS regulations.

The engine must:
- sum actual approved catalogue units, not default every course to 3 units;
- show the arithmetic and each course's units;
- identify missing or conflicting unit values;
- distinguish required, selected, proposed, submitted and officially confirmed courses;
- never reduce the displayed total by omitting an unresolved carryover;
- support policy-versioned limits and authorised exceptions.

**Policy decision still required:** whether all carryover units count toward the 24-unit limit, and which overload/special-registration exceptions are permitted.

## 8. Elective handling

Elective policy must be defined per programme, curriculum version and semester. Support:
- no elective requirement in a given semester;
- elective requirement with student choice;
- department-assigned elective;
- elective groups with minimum/maximum selection counts;
- restricted options, capacity limits and approved cross-faculty choices.

Recommend only options the student is eligible to take, actually offered, compatible with prerequisites and timetable constraints, and consistent with remaining elective-credit requirements. Student confirmation is required where choice belongs to the student. Do not force an elective when none is offered or required.

## 9. Roles and academic case management

- **Student:** view own verified history, proposed plan, reasons, outstanding/spilled-over obligations and correction requests.
- **Level Coordinator:** operationally review students in assigned department and level; verify evidence, triage registration conflicts, track carryovers and resumption cases, and recommend decisions within delegated authority.
- **HOD:** department-level oversight and decisions explicitly delegated by policy.
- **Dean:** faculty-level oversight.
- **Central academic administrator:** institution-wide catalogue, curriculum and policy administration, plus authorised exceptions.
- **Lecturer/course owner:** view and manage only assigned course information and authorised result workflows.
- **Super admin/technical operator:** platform operations only; technical privilege must not automatically confer academic authority to change grades or waive rules.

Coordinator appointments must be scoped by faculty, department and level, have effective dates, and be auditable. Backend resource-level authorization is mandatory; hiding UI controls is not access control. A student currently in a higher level must still be visible to their current coordinator even when a carryover originated in another level. Retain the original course/level context and support referral to the original course owner where needed.

No role may alter grades, waive prerequisites, approve overloads or clear carryovers unless the university has explicitly delegated that authority.

## 10. Deferment, interruption and resumption

Record approved academic status, effective dates, session/semester impact and the authorised decision. Preserve prior attempts and curriculum version. On resumption, generate a review plan that checks outstanding courses, next offerings, curriculum equivalencies, prerequisites and credit load. Do not request or expose medical diagnosis as part of routine academic planning; restrict access to any supporting documents according to approved privacy rules.

## 11. Data entities to design

- `Course` — canonical code, title, unit value, category, ownership, eligibility and active dates.
- `Programme` / `CurriculumVersion` / `ProgrammeCurriculumItem` — approved course requirements by programme, level and semester.
- `CourseOffering` — session, semester, course, offering type (regular/special), capacity/status and approving authority.
- `CourseRule` — prerequisite/corequisite/anti-requisite/recommendation/equivalency constraints and effective dates.
- `StudentProgrammeRecord` — programme, curriculum version, admission/cohort, progression and academic status.
- `CourseAttempt` — student, course, session, semester, attempt number, verified result and source.
- `OutstandingCourse` — unresolved obligation, original curriculum context, reason, next offering and lifecycle state.
- `CourseRegistration` — submitted/confirmed course registration reconciled to the official source.
- `RegistrationPlan` / `RegistrationPlanItem` — proposed plan, engine version, rule explanations, credit arithmetic and student decision.
- `ElectivePolicy` — allowed choice/assignment groups and credit/count constraints.
- `AcademicPolicyVersion` — approved credit caps, exception rules, prerequisite rules and effective dates.
- `AcademicRequest` — correction, equivalency, deferment/resumption and exception workflow.
- `CoordinatorAssignment` — scoped appointment and effective dates.
- `AcademicDecision` / `AcademicAuditLog` — authority, evidence, decision, reason, timestamp and before/after values.

Use stable references and immutable audit history for grades, official registration and academic decisions. Avoid embedding the whole academic history in the User document.

## 12. Integration and reconciliation

Preferred data sources, in order:
1. authorised university API with documented permission and data contract;
2. official portal export or verified registration slip/result document;
3. approved staff-entered records with evidence and second-person review where required.

Store source, import time, academic session, source identifier, verification status and reviewer. Detect mismatches between FUASK Connect's proposal and the official portal, present a correction case with a reference number, and track the responsible office and decision. Do not write to or automate the university portal without explicit authorisation and a supported integration.

## 13. Student-facing experience

The plan should be grouped into:
- **Carryovers available now** — first priority, with original level/semester and units;
- **Spilled-over carryovers** — still outstanding, not offered now, with next known offering or “not yet published”;
- **Compulsory current courses** — approved curriculum requirements;
- **Electives** — assigned or selectable only when policy requires;
- **Blocked / needs review** — exact rule, evidence gap, consequence and next action.

Each course row should explain why it is included, excluded, blocked or recommended. Provide total credits, rule source/version, last-updated time and a clear proposed-versus-official status. Support loading, empty, validation, offline, source-unavailable and permission-denied states.

## 14. Unresolved policy questions

These must be confirmed with the Registrar/Academic Affairs or the formally authorised academic office before rules are activated:

1. Do carryover units count toward the 24-unit standard maximum in every case? What exceptions exist?
2. Can a student take a dependent course while its prerequisite is outstanding, and who can authorise it?
3. Can an unavailable carryover receive an approved special offering in a different semester, or must the student wait for its normal semester?
4. Which result states create a carryover, and what evidence is authoritative?
5. What is the approved process for elective assignment, substitution and cross-faculty registration?
6. Who can approve equivalencies, overloads, prerequisite waivers and curriculum transitions?
7. What official portal exports/API are available, and who can authorise access?

Until confirmed, these are configurable policy gates—not assumptions encoded as hard rules.

## 15. Delivery phases and acceptance criteria

**Phase A — discovery:** obtain official regulations, programme curricula, course catalogue, current offerings, result/registration exports and role delegations. Map the existing portal workflow and correction process.

**Phase B — read-only academic record:** model verified courses, attempts, curriculum versions and offerings; import a small authorised pilot dataset; compare against official records.

**Phase C — deterministic planner:** implement carryover/spillover lifecycle, prerequisites, compulsory courses, elective policies and credit validation with explainable rules and extensive test fixtures.

**Phase D — coordinator review:** scoped dashboards, academic requests, decisions, audit trail and notifications.

**Phase E — student proposal and reconciliation:** student confirmation, official portal reconciliation and correction tracking. Only later consider an authorised write integration.

Acceptance requires:
- no unavailable carryover is lost or treated as cleared;
- available carryovers are prioritised according to approved policy;
- prerequisite blocks and authorised exceptions are explainable and auditable;
- elective absence/choice/assignment cases behave correctly;
- credit totals use approved unit values and never silently omit courses;
- deferment and curriculum changes preserve prior records;
- role/scope tests deny cross-department and cross-faculty access;
- imported data can be reconciled to its official source;
- the interface clearly distinguishes proposed from official registration;
- tests cover edge cases and the workflow is verified with authorised academic officers.

---
**Design status:** Baseline ready for policy validation and repository mapping. No academic registration code or production data has been changed.
