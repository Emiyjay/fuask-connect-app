# FUASK Connect Release Candidate — Tester Validation Matrix

**Purpose:** Give every tester the same repeatable checks and make findings actionable.  
**Status:** Test plan; results must be recorded against a specific build.  
**Rule:** Test only features visible in the build under test. A placeholder, disabled action or unavailable dependency is not a pass.

## 1. Build and test record

Complete before testing:

- Test run ID:
- Date/time (UTC):
- Frontend commit SHA / build URL:
- Backend commit SHA / API version:
- Environment: staging / production-approved / local
- Device and OS:
- Browser and version (if web):
- Network: Wi-Fi / mobile data / throttled / intermittent
- Test account role and scope (never record password, OTP, JWT or personal data):
- Tester:

## 2. Device and viewport coverage

| Target | Minimum coverage |
|---|---|
| Android phone | Small screen, normal portrait, landscape, keyboard open |
| Android tablet | Portrait and landscape, if supported |
| Desktop web | 1366×768 and 1920×1080 |
| Narrow web | 360px and 390px viewport |
| Network | Normal, slow 3G/throttled, offline, reconnect |

Record actual device/browser versions. Do not treat an emulator result as proof of behavior on a physical device.

## 3. Critical student journeys

### A. Public entry and onboarding
- [ ] Landing page loads without blank screen, broken image or horizontal overflow.
- [ ] Primary calls to action navigate to the correct screen.
- [ ] Get Started screen remains usable on short and narrow viewports.
- [ ] Legal/about links open the intended pages.
- [ ] Unsupported or unavailable staff registration is clearly explained, not presented as working.

### B. Student registration and verification
- [ ] Required fields and email format are validated.
- [ ] Matriculation preview matches the selected faculty, department, admission category and year.
- [ ] Leading zeroes in serial numbers are preserved.
- [ ] Unsupported admission formats are rejected with clear guidance.
- [ ] Transfer flow does not invent or accept an unconfirmed format.
- [ ] OTP screen handles wrong, expired and resent codes without losing the user's context.
- [ ] Email-provider failure is shown accurately; the UI does not falsely claim delivery.
- [ ] Duplicate registration/recovery behavior is recorded exactly.
- [ ] No OTP, password, token or full sensitive payload appears in screenshots or logs.

### C. Login and session lifecycle
- [ ] Valid student can log in.
- [ ] Invalid credentials show a safe, understandable error.
- [ ] Session survives app/browser refresh as designed.
- [ ] Logout clears the session and protected screens require authentication.
- [ ] Expired/invalid session returns the user to login without a white screen.
- [ ] Suspended/inactive account behavior is tested only with approved test accounts.
- [ ] Web and Android behavior are checked independently.

### D. Home and navigation
- [ ] Home loads useful content or an honest empty state.
- [ ] Every visible tab opens the intended screen.
- [ ] Loading, empty, offline and server-error states are distinguishable.
- [ ] Retry works after reconnecting.
- [ ] Pull-to-refresh does not duplicate content or clear valid data on failure.
- [ ] Back navigation does not trap the user or unexpectedly log them out.

### E. Learning, timetable and campus features
- [ ] Learning Hub loads the user's eligible groups/materials.
- [ ] A student cannot view another cohort's restricted materials.
- [ ] Timetable and examination sections distinguish no data from request failure.
- [ ] Missing official timetable documents are explained accurately.
- [ ] Marketplace and Clubs load, refresh and show genuine empty/error states.
- [ ] Join/upload/publish actions are tested only with authorised test roles and synthetic data.
- [ ] Profile and About screens show accurate information and working navigation.

### F. Messaging and notifications
- [ ] Conversation list and conversation screens load for the signed-in test user.
- [ ] User cannot access another user's private conversation by changing an identifier.
- [ ] Message send/receive behavior is tested only between synthetic test accounts.
- [ ] Notification screen is marked unavailable until its compatible backend dependency is deployed.
- [ ] No placeholder action is reported as a successful feature.

## 4. Reliability and performance observations

For each critical journey, record:
- Time from tap/navigation to usable content.
- Whether loading feedback appears promptly.
- Number of taps and whether any action is duplicated.
- API status/error shown to the user (if visible).
- Whether old data remains available when refresh fails.
- Memory/battery/heat observations on physical Android devices.
- Any app crash, browser freeze, blank screen, excessive image loading or layout shift.

For network tests:
- Start the journey online.
- Disable connectivity during a read.
- Restore connectivity.
- Confirm the app reports the failure and offers a working retry.
- Confirm no duplicate write occurs after reconnecting.

## 5. Accessibility and usability
- [ ] Text remains readable at increased system font size.
- [ ] Controls have clear labels and adequate touch targets.
- [ ] Focus/keyboard order is usable on web.
- [ ] Important state is not conveyed by colour alone.
- [ ] Keyboard does not cover registration/login actions.
- [ ] Content remains usable without relying on animation.
- [ ] No critical information is clipped or hidden by fixed headers/footers.

## 6. Defect severity

| Severity | Definition | Release handling |
|---|---|---|
| P0 — Critical | Data exposure, account takeover, destructive data loss, production outage | Stop testing/release; escalate immediately |
| P1 — High | Core journey blocked, cross-scope access, repeated crash, registration/login unusable | Release blocker |
| P2 — Medium | Major feature degraded with a workaround, frequent visual or functional defect | Fix or owner-approved exception |
| P3 — Low | Minor visual, copy or edge-case issue | Track and schedule |

## 7. Defect report template

Copy this template for every issue:

### [P1/P2/P3] Short, specific title
- **Build / commit:**
- **Environment:**
- **Device / OS / browser:**
- **Account role/scope:** (test account only)
- **Screen / route:**
- **Preconditions:**
- **Steps to reproduce:**
  1.
  2.
  3.
- **Expected result:**
- **Actual result:**
- **Frequency:** always / intermittent / once
- **Impact:** who is blocked and what task cannot be completed?
- **Evidence:** screenshot or short recording with secrets and personal data removed
- **Related API status/request ID:** if available; never include tokens or OTPs
- **Workaround:**
- **Retest result and build:**

## 8. Triage rules

1. Reproduce on the exact reported build before changing code.
2. Separate frontend presentation defects from API, authorization, database and hosting failures.
3. Group duplicates under one canonical issue; preserve device-specific reproduction notes.
4. Every accepted issue gets severity, owner, status and retest criteria.
5. Close only after the fix is tested on the original failing device/environment and one adjacent target.
6. Do not send real student records, passwords, OTPs, tokens or private conversations in tester reports.
7. Never use real student accounts for stress or destructive tests.

## 9. Release candidate exit criteria

- All P0/P1 findings are resolved and retested.
- Every critical journey has at least one successful Android run and one web run, where web is supported.
- No false success, blank screen or silent failure remains in a critical journey.
- P2 exceptions have an owner, workaround and explicit release decision.
- Tester findings reference the exact build and backend SHA.
- Staging performance results and operational readiness are reviewed separately from manual UI acceptance.
