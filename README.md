# Employee Leave Management System (ELMS)

> **Status:** Stage 00 approved; Stage 01 — Development Environment and Project Foundations started, 16 December 2026 (Mauritius). No application installation, implementation, deployment or runtime QA has been verified yet.

## Product vision and context

ELMS is an independent full-stack recruitment-assessment project. Informal time-off messages make it difficult for employees to track decisions and for managers to review requests. The product centralises submission, review and persistent outcomes for office-based employees and field technicians who may only have access to a phone. It will be an English-language responsive web application, with separate employee and manager workspaces, a shared API and persistent PostgreSQL storage. The initial release prioritises correctness, usability, privacy, verification and reproducible setup over feature count.

**Assessment target:** at least one complete cross-role workflow, with both approval and rejection supported. Planned target submission: 21 December 2026; HR deadline: 22 December 2026. All leave rules below are candidate-defined assumptions, not Grubbs company policies or legal entitlement rules.

## User personas and journeys

- **Field employee:** smartphone-first access, quick leave or emergency absence request, understandable connectivity feedback.
- **Office employee:** desktop or mobile, flexible date/duration selection, request history and clear outcomes.
- **Manager:** dedicated queue for assigned employees, per-date review, feedback and decision history; optional team availability indication.

1. Employee signs in with a seeded username/password, lands on their employee workspace, chooses category and consecutive date range, adjusts daily duration, adds any required explanation, previews total and submits. API validates and persists a Pending request plus date records. Confirmation and history are displayed.
2. Manager signs in, sees only assigned employees, opens pending request, decides every date, provides a reason for each rejection, confirms and saves the entire batch. Processed request leaves the queue; decision history is accessible.
3. Employee returns, opens their request and sees saved overall status, individual outcomes, reasons and decision timestamp.
4. **Should-have:** employee withdraws own pending request, optionally enters explanation; cancellation stays in history and releases date slots.

Unsuccessful journeys: incorrect login; expired session; invalid date or text; conflicting leave; missing decision/required rejection reason; direct access to another user's records; duplicate or concurrent submissions/reviews. Do not claim these are tested until actual QA.

## Initial scope (MoSCoW)

| Priority | Features |
|---|---|
| Must | Working username/password login/logout; Django sessions and CSRF; 4 employees and 2 managers (2 per manager); separate role landing pages; ownership/team permissions; request creation, history and details; four categories; consecutive ranges and half-days per date; validation and overlap prevention; pending queue and decision history; date-level approval/rejection, reasons, atomic review, partial approval and decision timestamps; responsive desktop/mobile; PostgreSQL, migrations, repeatable seed data and Docker setup; manual QA, traceability and handover |
| Should | Cancel pending request with optional reason; optional approval comments; dashboard request counts and total approved leave days (including approved dates in mixed requests); search/filter; approve-all/reject-all shortcuts; advisory existing approved team leave by AM/PM; critical automated tests |
| Could | Calendar views, optional leave balance tracking (not enforced), extended audit history, CSV export, basic PWA installability and offline error feedback; additional automated tests; optional deployment |
| Won't | Native mobile application, public registration, password changes/reset, changing submitted requests, manager leave applications, notifications, offline submissions, payroll, multi-company, AI-powered recommendations |

## Initial business rules

| ID | Rule |
|---|---|
| BR-01 | Only authenticated employees submit their own leave. |
| BR-02 | Employees access only their own requests. |
| BR-03 | Managers access assigned employees only. |
| BR-04 | Each user has exactly one application role. |
| BR-05 | Each employee has one assigned manager. |
| BR-06 | Each request has one leave category. |
| BR-07 | Dates in one request are consecutive; scattered periods need separate requests. |
| BR-08 | Maximum 90 inclusive calendar dates. |
| BR-09 | Each date is Full Day, Morning (AM) or Afternoon (PM). |
| BR-10 | Full day = 1; AM/PM = 0.5; backend computes totals. |
| BR-11 | Calendar days include weekends and holidays. |
| BR-12 | Today is permitted for every category. |
| BR-13 | Local Leave and Other cannot include past dates. |
| BR-14 | Sick Leave and Absence may begin as early as local today minus 30 calendar days (inclusive). |
| BR-15 | Sick Leave and Absence may span past and future if every date qualifies. |
| BR-16 | Other and Absence require a non-whitespace explanation; Local and Sick optional. |
| BR-17 | Employee explanation, rejection/approval comment and cancellation explanation each max 500 characters. |
| BR-18 | Pending or approved days overlap when same employee/date has intersecting AM/PM slots; opposite halves are compatible. |
| BR-19 | New submissions are Pending. |
| BR-20 | Manager must decide every requested date exactly once. |
| BR-21 | Each rejected date requires its own non-whitespace explanation. |
| BR-22 | Manager cannot change date or requested duration. |
| BR-23 | Save every date decision atomically; no partial saves. |
| BR-24 | Derive overall status: Pending, Approved, Rejected, Partially approved; Cancelled if optional cancellation used. |
| BR-25 | Final manager decisions cannot be edited. |
| BR-26 | If cancellation implemented, employee may withdraw own Pending request only. |
| BR-27 | Cancellation reason optional; retain timestamp and history. |
| BR-28 | Rejected/cancelled dates do not block new requests. |
| BR-29 | No permanent deletion through employee/manager UI. |
| BR-30 | No leave balance enforcement or payroll implications in MVP. |

Date validation uses Mauritius local date, `Indian/Mauritius`. Absence is unexpected or emergency time away not covered by another category; no paid/unpaid or legal entitlement classification. Avoid requiring medical diagnosis. Distinguish total approved leave days from remaining entitlement. Optional dashboard stats default to all-time, explicitly labelled. Team availability is advisory and should exclude the requesting employee, count only approved slots within manager scope, and avoid exposing unnecessary explanations.

Request state: Pending → Approved (all approved), Rejected (all rejected), Partially approved (mixed), or Cancelled (optional, only while Pending). No persistent in-progress review state. Cancelled header overrides pending date records for display and conflicts. The model and concurrency mechanism are proposed pending technical validation.

## Framework choices and logical architecture

- **Frontend:** Next.js, React, TypeScript, App Router (planned), Tailwind CSS and shadcn/ui. Independent ELMS identity inspired by energy-industry colours, not an official company product; no Grubbs logo.
- **Backend:** Python, Django, Django REST Framework (DRF), Django ORM; business rules and permissions enforced server-side.
- **Persistence:** PostgreSQL with migrations, repeatable synthetic seed and named volume.
- **Authentication:** Django session-based authentication with CSRF protection including unauthenticated login; proposed same-origin `/api/` forwarding from Next.js to Django. Validate cookie/origin forwarding during setup; no custom password hashing. Production HTTPS and cookie settings will be documented separately from local assessment setup.
- **Tooling:** uv, npm, Git/GitHub, Docker Compose, GitHub Projects and Issues. Choose supported versions and pin dependencies during environment check; no invented version numbers.

```text
Desktop / mobile browser
         |
Next.js frontend (same-origin API forwarding planned)
         |
Django REST API (authentication, permissions, validation, transactions)
         |
PostgreSQL (persistent named volume)
```

One repository: `frontend/` and `backend/` each with Dockerfile; root `compose.yaml`, `.env.example`, `.gitignore`, README and notice. Backend applications planned: `accounts` and `leave_requests`. Conceptual data model: User (username, role, manager relation); LeaveRequest (employee, category, explanation, submission/cancellation metadata); LeaveRequestDate (request, date, duration, decision, reviewer, timestamp and comment). Unique request-date, bounded text, valid status/duration and other constraints to be designed. Concurrency plan: use PostgreSQL transactions and consistent locking around employee overlap checks and pending review/cancellation; verify actual behaviour.

### Synthetic access test plan

Four employees (`employee01`–`employee04`) and two managers (`manager01`, `manager02`), first two employees assigned to manager01, remaining two to manager02. No public registration. Names and test credentials will be synthetic and documented only when created; no real passwords or employee data. Managers cannot request leave in MVP; employees cannot review or access other employees; managers cannot see other teams or change final decisions.

## Initial decision log (16 December 2026)

The candidate selected the product direction over three discovery rounds and final planning approval. This is the initial version; append changes with date, rationale, user impact and verification rather than rewriting history. Verification below is planned, not executed.

| ID | Decision | Rationale / user impact | Planned verification |
|---|---|---|---|
| D01 | Responsive web first; no native mobile app; PWA optional | Field and office users share one accessible interface; native would add a separate delivery burden. | Desktop/mobile workflow and optional installability test. |
| D02 | Next.js/TypeScript + Django/DRF, PostgreSQL, Docker Compose | Match chosen company stack and learn new frameworks; maintain distinct frontend/API and persistent relational storage. | Run all three services and verify clean setup. |
| D03 | Tailwind CSS + shadcn/ui; independent ELMS branding, no company logo | Reusable accessible components and original interface; colour inspiration only. | Review keyboard access, contrast, responsive layout and assets. |
| D04 | uv + npm with lockfiles | Reproducible dependencies and familiar Python tooling. | Verify resolved versions/lockfiles and container builds. |
| D05 | Username/password, pre-created accounts, separate employee/manager workspaces | Avoid registration and unnecessary account management; role derived from backend. | Test both roles, wrong login, no cross-role access. |
| D06 | Django sessions with CSRF; proposed same-origin API forwarding | First-party browser app benefits from server-side sessions; avoid token lifecycle complexity. | Test login CSRF, session cookie, authenticated mutations, logout; verify proxy configuration. |
| D07 | Four employees and two managers; two per manager | Demonstrate resource isolation beyond minimum sample account count. | Seed repeatedly and test cross-employee/cross-manager denials. |
| D08 | Consecutive periods only; per-date Full/AM/PM; master-detail records | Avoid scattered date selector complexity while allowing realistic half-day requests. | Verify date rows, duration totals and incompatible/compatible overlaps. |
| D09 | Date-level decisions submitted as one batch; per-date rejection reason; no duration edits | Flexible review while ensuring an understandable final outcome and atomic integrity. | Test all-approved, all-rejected, mixed and invalid/incomplete decisions. |
| D10 | Local, Sick, Absence, Other; unexpected/emergency Absence; past dates for Sick/Absence only, 30-day boundary, same-day for all, 90-day maximum, mixed past/future allowed | Support practical field and office needs without statutory leave/policy complexity. | Boundary tests using Mauritius local date. |
| D11 | Calendar days include weekends/holidays; no leave entitlement enforcement | Simple schedule-neutral prototype; avoid assuming actual company policies. | Verify calendar ranges and absence of balance claims. |
| D12 | Reasons required for Other/Absence; 500-char text maximum | Communicate context without forcing health disclosure. | Required/optional/whitespace and length boundary checks. |
| D13 | Pending/approved slot conflicts blocked; rejected/cancelled slots released | Prevent double booking while allowing opposite halves and new requests. | Test direct API conflicts and simultaneous submissions. |
| D14 | Cancellation Should-have, optional explanation; no edits or final-state reversal | Allow withdrawal without losing history; protect reviewed records. | If implemented, test cancellation, resubmission and review race. |
| D15 | Dashboard counts and total approved duration; team availability advisory Should-have | Distinguish request counts from days; inform managers of existing team leave without automatic rejection. | Check mixed approvals, team-only counts and AM/PM availability. |
| D16 | English only; no password changes/reset, public registration, payroll or notifications | Control one-week scope. | Verify UI and document exclusions. |
| D17 | GitHub Projects + Issues, private during development, public before submission, rights reserved with limited evaluation permission | Keep initial evidence traceable and avoid premature public exposure. | Check board history, repository visibility, notice and final content scan. |

### Changes after baseline

None yet. Record future entries with date, decision ID, old/new behaviour, rationale, scope impact and actual verification.

## Initial ordered delivery plan (16 December 2026)

[Repository issues](https://github.com/fxrhxxn/employee-leave-management-system/issues) · [ELMS Development and Delivery project](https://github.com/users/fxrhxxn/projects/1). Work will be tracked by task ID; default statuses Backlog, Ready, In progress, In review, Done. Priorities and acceptance checks in the issues and below. Initial plan retained in Git; capture dated board snapshots/exports and progress throughout. [Initial board snapshot — 16 December 2026](docs/evidence/planning/2026-12-16-initial-board.csv) is a dated transcription of observed project statuses linked to the actual issues, not a native GitHub export. At capture: 24 issues; T01/T02 In review, T03 Ready, remaining 21 Backlog. No application work or QA has started. Optional tasks may be explicitly deferred rather than completed before QA.

| Task | Objective | Priority | Depends on | Completion check |
|---|---|---|---|---|
| [T01](https://github.com/fxrhxxn/employee-leave-management-system/issues/1) | Record the initial product plan | Must | — | README contains the dated original baseline; no implementation or QA results are claimed. |
| [T02](https://github.com/fxrhxxn/employee-leave-management-system/issues/3) | Establish the repository and planning board | Must | T01 draft | Board contains planned tasks with dependencies and acceptance checks; README links tracker; verify visibility and preserve baseline before implementation. |
| [T03](https://github.com/fxrhxxn/employee-leave-management-system/issues/2) | Verify development tools | Must | — | Versions and missing dependencies identified; chosen supported versions pinned before scaffolding. |
| [T04](https://github.com/fxrhxxn/employee-leave-management-system/issues/4) | Initialise Next.js and Django | Must | T02, T03 | Both apps start; no unnecessary features or dependencies; lockfiles and appropriate ignores included. |
| [T05](https://github.com/fxrhxxn/employee-leave-management-system/issues/5) | Configure PostgreSQL and Docker Compose | Must | T04 | All three services start and communicate; restart preserves records; migrations reproducible; destructive reset separate. |
| [T06](https://github.com/fxrhxxn/employee-leave-management-system/issues/7) | Implement user model, roles and manager assignments | Must | T05 | Migrations apply; invalid assignments are prevented; password storage uses Django hashing. |
| [T07](https://github.com/fxrhxxn/employee-leave-management-system/issues/6) | Create repeatable synthetic sample data | Must | T06 | Repeated seed is safe and does not duplicate accounts or unexpectedly overwrite leave records; document credentials only for assessment. |
| [T08](https://github.com/fxrhxxn/employee-leave-management-system/issues/8) | Implement authentication API | Must | T07 | Valid/invalid login, logout, unauthenticated access and missing/invalid CSRF (including login) tested; no plaintext passwords stored. |
| [T09](https://github.com/fxrhxxn/employee-leave-management-system/issues/12) | Build login and role-based frontend routing | Must | T08 | Both roles navigate to correct workspace; unexpected session expiry produces useful feedback; backend remains authoritative. |
| [T10](https://github.com/fxrhxxn/employee-leave-management-system/issues/11) | Create leave request and date models | Must | T06 | Models and migrations support consecutive dates, unique dates within a request, valid duration/status, nullable decision fields and persistent data. |
| [T11](https://github.com/fxrhxxn/employee-leave-management-system/issues/10) | Implement leave validation and conflict prevention | Must | T10 | Boundary cases (30/90 days, same-day, whitespace, 500 chars, mixed dates, opposite half-days) and concurrent submissions tested. |
| [T12](https://github.com/fxrhxxn/employee-leave-management-system/issues/9) | Implement employee APIs | Must | T08, T11 | Valid request persists with dates atomically; invalid requests rejected; employees cannot read another user's data or choose their own owner/role. |
| [T13](https://github.com/fxrhxxn/employee-leave-management-system/issues/15) | Build employee leave interface | Must | T09, T12 | Employee can sign in, submit, see Pending and retrieve saved request; validation and error states are clear. |
| [T14](https://github.com/fxrhxxn/employee-leave-management-system/issues/14) | Implement manager leave review API | Must | T08, T12 | Manager can retrieve assigned pending requests only; cross-team access denied; every date has exactly one decision; every rejected date has valid reason; requested dates/duration immutable; decisions atomic; derived status correct; repeated/conflicting reviews rejected; record QA evidence. BR-03, BR-20–25. |
| [T15](https://github.com/fxrhxxn/employee-leave-management-system/issues/16) | Build manager review interface | Must | T14 | Full approval, full rejection and mixed decisions complete successfully; incomplete review cannot submit; saved outcome displayed. |
| [T16](https://github.com/fxrhxxn/employee-leave-management-system/issues/13) | Self-review and merge the manager workflow PR | Must | T14–T15 | PR links tasks, describes actual changes and checks, has review evidence and is merged without unresolved blocking defects. |
| [T17](https://github.com/fxrhxxn/employee-leave-management-system/issues/19) | Verify employee outcome tracking | Must | T13, T16 | Employee returns later and sees saved per-date outcomes and explanations; PostgreSQL persists decision; record evidence. |
| [T18](https://github.com/fxrhxxn/employee-leave-management-system/issues/17) | Refine responsive UI and accessibility | Must | T17 | Core workflows usable at representative desktop/mobile widths and by keyboard; contrasts and labels reviewed; no Grubbs logo. |
| [T19](https://github.com/fxrhxxn/employee-leave-management-system/issues/20) | Implement selected Should-have enhancements | Should | T17 | Each selected enhancement verified; explicitly defer unfinished items; cancellation only while pending and atomic against review; counts correctly distinguish requests and days. |
| [T20](https://github.com/fxrhxxn/employee-leave-management-system/issues/18) | Evaluate Could-have enhancements and PWA | Could | T18; T19 completed or deferred | Record implemented vs deferred; if PWA implemented, test compatible secure context and avoid caching authenticated records; no offline leave submissions. |
| [T21](https://github.com/fxrhxxn/employee-leave-management-system/issues/21) | Execute consolidated manual QA and resolve defects | Must | T17–T18; T19–T20 completed or deferred | README QA table has preconditions, steps/data, expected/actual, pass/fail/not tested; evidence, defects, retests and gaps recorded. |
| [T22](https://github.com/fxrhxxn/employee-leave-management-system/issues/23) | Maintain README, decision log and evidence | Must | Throughout | Evidence links resolve; initial plan remains identifiable; distinguish planned/working/verified/incomplete/untested. |
| [T23](https://github.com/fxrhxxn/employee-leave-management-system/issues/24) | Verify clean-checkout installation | Must | T21, T22 | Reviewer can run independently; normal shutdown preserves data; unverified steps explicitly disclosed. |
| [T24](https://github.com/fxrhxxn/employee-leave-management-system/issues/22) | Final repository review and submission preparation | Must | T23 | Submission-ready public repository and accessible evidence verified; no recruitment PDF/HR correspondence published; candidate submits through prescribed channel. |

### Timing and learning plan

| Date | Target |
|---|---|
| 16 Dec | Finish baseline and board; verify tools; scaffold/containerise |
| 17 Dec | Learn Django models/migrations/session/CSRF; authentication and data models |
| 18 Dec | Learn DRF serializers and React/Next.js forms; employee workflow |
| 19 Dec | Manager review API/UI, transactional decisions; meaningful PR and self-review |
| 20 Dec | Responsive usability, selected enhancements, manual QA and fixes |
| 21 Dec | Consolidated QA, clean-checkout, documentation and submission readiness |
| 22 Dec | Contingency, official deadline |

These dates are targets, not claims of completion. Learn → design → implement → verify → document → commit. Incremental meaningful commits; manager review developed on a branch and reviewed in a PR before merging. Do not use solely a final checklist: update tracker during delivery and preserve initial planning evidence.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| New frameworks and tight deadline | Learn just-in-time; deliver vertical slice and defer optional scope |
| CSRF/session forwarding | Verify early through browser and direct API; test login, logout and mutations |
| Cross-team data leakage | Backend scoped queries and object permissions; multi-account tests |
| Date overlaps and concurrent transitions | Slot-aware validation, transactions and locking; direct/concurrent checks |
| Inconsistent date outcomes | Atomic complete batch and derived overall status |
| Docker/setup failures | Containerise early, document versions and migrations; clean-checkout check |
| Sensitive data/credentials | Synthetic samples, ignored private environment files; never cache authenticated API data in PWA |
| Inadequate usability/accessibility | Check keyboard focus, labels, error messages, touch-friendly sizes and desktop readability |
| Missing evidence or misunderstood AI code | Update tracker and decisions, keep actual QA evidence, review and explain code |
| Time pressure | Reserve final QA/handover window; explicitly disclose incomplete work |

## Getting started (to complete during implementation)

Application is not yet implemented. Replace this section with verified prerequisites and versions, extra dependencies, clone/env setup, Docker Compose build/start, migrations, repeatable seed data, actual application URLs and synthetic credentials. Explain automatic vs manual steps, applicable test commands, normal stop/persistence vs separately labelled destructive reset. Record clean-checkout results and any unverified instructions. No commands are claimed working yet.

## Verification and QA — planned; no results yet

Execute manual end-to-end and direct API/database checks; add reproducible evidence for important results. Expand each row with actual test data and steps when executing. Automated tests complement manual QA.

| Scenario / preconditions | Steps / test data | Expected result | Actual result | Status |
|---|---|---|---|---|
| Login / seeded users | Valid and invalid credentials, missing CSRF, logout | Proper role, invalid rejected; session invalidated | — | Not tested |
| Access isolation / 2 teams | Employee A accesses B; manager A accesses other team; employee calls review endpoint; unauthenticated access | All forbidden; valid scope allowed | — | Not tested |
| Dates / employee session | Same day, 30/31 days past, 90/91 dates, invalid ranges, mixed past/future | Only permitted dates accepted | — | Not tested |
| Durations and overlap | Full/AM/PM; conflicting or opposite half; rejected/cancelled slots | Correct totals and conflict checks | — | Not tested |
| Text | Empty, whitespace, 500/501 chars; all categories | Required and maximum rules enforced | — | Not tested |
| Employee submission | Valid several-date request | Pending header + dates persist; confirmation and history | — | Not tested |
| Manager review | All approve, all reject, mixed; rejected missing reason; missing/duplicate date | Correct persistent status and per-date outcomes; invalid review saves nothing | — | Not tested |
| Employee returns | Logout/login or new session | Own persisted decisions and comments displayed | — | Not tested |
| Concurrent actions | Conflicting create/review/cancel if implemented | No duplicate booking or conflicting final state | — | Not tested |
| Optional cancellation / pending | Own pending withdrawal, final/foreign attempts | Only own Pending can cancel; history retained, slots released | — | Not tested |
| Persistence / seeded database | Normal restart, repeat seed | Records preserved; no duplicate accounts | — | Not tested |
| UX | Desktop/mobile widths, keyboard, connection error | Complete accessible workflow and meaningful feedback | — | Not tested |
| Clean checkout | Follow final README from fresh clone | Reviewer can run unaided | — | Not tested |

### Defects, fixes and retests

None recorded; runtime QA has not started. Record actual defects, fixes, retests and remaining gaps here. Link supporting evidence under `docs/evidence/` as created. No test pass is inferred from design.

## Effort and AI usage

| Date | Activity | Approximate actual effort | AI assistance | Checks |
|---|---|---|---|---|
| 15–16 Dec | Assessment analysis, product discovery and planning | Approximately 4 hours (candidate-reported) | ChatGPT: alternatives, requirements, plan draft | Candidate selected decisions and approved the planning baseline on 16 December |

During implementation record actual time, tool and contribution (including Codex if used), manual/code checks and known limitations. Do not invent hours or verification. AI-assisted work remains the candidate's responsibility. Full chat logs are unnecessary.

## Handover and limitations

Stage 00 completed and approved by the candidate on 16 December 2026: README, GitHub project board, issues and copyright notice reviewed; approximate planning effort reported as four hours. Repository and linked Kanban board created privately; planning files committed and 24 issues imported. Stage 01 has started with environment verification (T03); framework versions, actual setup, source implementation, sample accounts, QA, PR and final tracker evidence remain pending until verified. No official company policy, production readiness, legal compliance, cloud deployment or full HR functionality is claimed. Review repository history for secrets, personal data, and recruitment correspondence before making public; submit via the prescribed channel only after candidate confirmation. See [NOTICE.md](NOTICE.md) for evaluation-only permissions.
