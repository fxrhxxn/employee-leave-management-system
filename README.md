# Employee Leave Management System (ELMS)

> **Status:** Stage 00 approved; Stage 01 development foundations implemented and locally verified on 16 December 2026 (Mauritius). Stage 02 database foundation is implemented: custom users, initial migrations, synthetic seed data and leave models. Targeted pre-commit remediation is implemented and locally verified against PostgreSQL (24 foundation tests passed). Authentication API, leave workflows and end-to-end acceptance testing remain pending.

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

- **Frontend:** Next.js, React, TypeScript, App Router, Tailwind CSS and shadcn/ui. Independent ELMS identity inspired by energy-industry colours, not an official company product; no Grubbs logo.
- **Backend:** Python, Django, Django REST Framework (DRF), Django ORM; business rules and permissions enforced server-side.
- **Persistence:** PostgreSQL with migrations, repeatable synthetic seed and named volume.
- **Authentication:** Django session-based authentication with CSRF protection including unauthenticated login; same-origin `/api/` forwarding from Next.js to Django (health endpoint verified). Validate cookie/origin forwarding and CSRF enforcement during authentication implementation; no custom password hashing. Production HTTPS and cookie settings will be documented separately from local assessment setup.
- **Tooling:** uv, npm, Git/GitHub, Docker Compose, GitHub Projects and Issues. Resolved versions are recorded below; application dependency lockfiles are committed.

```text
Desktop / mobile browser
         |
Next.js frontend (same-origin API forwarding implemented)
         |
Django REST API (health endpoint implemented; business endpoints planned)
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

| Date | Decision | Rationale and verification |
|---|---|---|
| 16 Dec 2026 | D18 — Use trailing slashes consistently and proxy `/api/:path*/` through Next.js (D06 implementation). | Align with Django URL conventions. Direct/proxied GET returned 200, slashless request redirected once (308 → 200), POST to GET-only health endpoint returned 405; browser fetch confirmed by candidate. Authentication/CSRF not yet tested. |
| 16 Dec 2026 | D19 — Defer initial Django migrations until the custom user model is defined. | Avoid replacing the default user table after migration. T05 migration reproducibility is carried into T06; no initial migrations applied yet. |
| 16 Dec 2026 | D20 — Temporarily pin ESLint 9.39.5. | ESLint 10 conflicted with three plugin peer ranges. Pin resolved dependency tree, lint and build passed; package reported unsupported. Revisit before submission if a compatible supported version is available. |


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

## Getting started

### Development stack (verified locally, 16 December 2026)

| Component | Version |
|---|---|
| Node.js / npm | 26.13.0 / 12.2.3 |
| Next.js / React / TypeScript | 16.5.2 / 19.3.1 / 5.9.3 |
| Tailwind CSS / shadcn CLI | 4.3.3 / 4.24.1 |
| ESLint | 9.39.5 (temporary compatibility pin; unsupported) |
| Python / uv | 3.12.16 / 0.13.7 |
| Django / Django REST Framework | 5.2.20 LTS / 3.18.3 |
| PostgreSQL / psycopg | 17.12 / 3.3.10 |
| Docker Engine / Compose | 29.10.2 / v5.8.1 |
| Git | 2.45.1.windows.1 |

### Prerequisites and local configuration

Git and a running Docker installation with Compose are required for container-based development. Local Node.js/npm and Python/uv are useful for running lint, builds and Django commands outside containers; the container images supply their own runtimes. The verified environment was Windows with Docker Desktop and WSL 2.

Clone the repository (access required while private), enter its root directory, and copy the example environment file **only if** you have no existing local configuration. In PowerShell:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `.env` and set a unique non-empty `DJANGO_SECRET_KEY` and `POSTGRES_PASSWORD` (generate them locally using a secure random generator, for example Python's `secrets.token_urlsafe(48)`). Do not commit the real values. Example database settings are `elms`, `elms_user`, host `127.0.0.1` and host port `5433`. Compose uses `db:5432` for Django inside the Docker network; do not alter initialized database credentials without coordinating the database change.

### Start the development services

```bash
docker compose up -d --build --wait
docker compose ps
```

The individual build, start and communication checks have been verified locally; the combined fresh-clone procedure remains to be verified. The Dockerfiles run development servers, not production servers.

| Service | Address |
|---|---|
| Next.js starter page | http://localhost:3000/ |
| Django direct health check | http://localhost:8000/api/health/ |
| Same-origin health check | http://localhost:3000/api/health/ |
| PostgreSQL (host-only mapping, default) | 127.0.0.1:5433 |

The browser uses relative URLs such as `/api/health/`. Next.js forwards to `http://backend:8000` in Compose and falls back to `http://127.0.0.1:8000` for local development. Ports are bound to loopback; physical mobile access and production deployment are not yet configured.

### Verification commands

From the root:

```bash
docker compose config --quiet
docker compose ps
curl -i -H "Accept: application/json" http://localhost:3000/api/health/
```

Use `curl.exe` instead of `curl` in Windows PowerShell 5.1. Expected health response: HTTP 200 and `{"status":"ok"}`. For frontend checks, enter `frontend/`, run `npm ci` if installing locally, then `npm run lint`, `npx tsc --noEmit` and `npm run build`. For local backend checks, install dependencies with `uv sync --locked` from `backend/`, then use the local Django utility documented below.

### Normal shutdown and persistence

```bash
docker compose down
```

Normal shutdown removes containers and the Compose network but preserves the named `postgres_data` volume. Use `docker compose up -d --wait` to recreate the services. If application code changes, rebuild the affected image.

### Destructive database reset — not normal shutdown

**Warning:** The following command removes Compose-managed data volumes, including the PostgreSQL data volume. It destroys stored ELMS records. Never run it as part of ordinary shutdown; use it only for an intentional reset with no required data (or after a verified backup).

```bash
docker compose down -v
```

This destructive command was documented, not executed during Stage 01.

### Current limitations

Custom users, leave models, initial migrations and synthetic accounts are implemented, with earlier local PostgreSQL verification recorded below. The explicit-role forward migration is applied and all 24 foundation tests pass against local PostgreSQL. Login/API and leave workflows are not implemented. Stage 02 Docker verification, full clean-checkout installation and end-to-end user testing remain outstanding.

## Verification and QA

### Stage 01 — Foundation verification (16 December 2026)

| Verification | Actual result |
|---|---|
| Next.js development server, ESLint, TypeScript and production build | Passed |
| Django system checks | Passed |
| PostgreSQL connection through psycopg/Django | Passed; database `elms`, user `elms_user` |
| Docker image builds, service startup and communication | Passed |
| Named volume persistence | Passed; SQL probe survived full container removal and recreation; probe removed afterward |
| Running container image consistency | Passed; both matched latest locally built image |
| Direct and proxied health endpoint | HTTP 200, `{"status":"ok"}` |
| Slashless API request | HTTP 308 then 200 |
| POST to GET-only health endpoint | HTTP 405 |
| Browser fetch to `/api/health/` | Passed (candidate confirmed corrected request) |
| Initial migrations and repeatability | Deferred to custom user model (T06) |
| Fresh-clone setup | Pending |

Evidence: candidate-provided PowerShell/Docker outputs and browser confirmation, reviewed against committed repository configuration by ChatGPT; no independent runtime execution by the reviewer. See [T05](https://github.com/fxrhxxn/employee-leave-management-system/issues/5).

### End-to-end QA plan — not yet executed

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

- WSL was initially disabled/corrupted; enabled the feature and repaired WSL (3.0.5), then verified Docker with hello-world.
- ESLint 10 peer dependency conflicts resolved by temporarily pinning ESLint 9.39.5; lint, build and dependency-tree checks passed. Unsupported version remains a limitation.
- Dockerfile casing corrected in Compose to match the committed filenames; subsequent build succeeded on Windows. Linux clean-checkout verification remains pending.
- Earlier stale/unusual Docker container image references resolved by recreating containers; matching image IDs verified.
- Browser test initially requested `/api/healthy/` (404/HTML response); corrected to `/api/health/`, candidate confirmed success.
- Business functionality and end-to-end QA remain pending. No test pass is inferred from design.

## Effort and AI usage

| Date | Activity | Approximate actual effort | AI assistance | Checks |
|---|---|---|---|---|
| 15–16 Dec | Assessment analysis, product discovery and planning | Approximately 4 hours (candidate-reported) | ChatGPT: alternatives, requirements, plan draft | Candidate selected decisions and approved the planning baseline on 16 December |
| 16 Dec | Stage 01 — environment, scaffolding, containerisation and API routing | Approximately 3 hours (candidate-reported) | ChatGPT: theory, configuration/code suggestions, troubleshooting, GitHub review and documentation | Candidate executed local checks, reviewed outputs and authorised finalisation; reviewer did not execute containers independently |

During implementation record actual time, tool and contribution (including Codex if used), manual/code checks and known limitations. Do not invent hours or verification. AI-assisted work remains the candidate's responsibility. Full chat logs are unnecessary.

## Handover and limitations

Stage 00 completed and approved by the candidate on 16 December 2026: README, GitHub project board, issues and copyright notice reviewed; approximate planning effort reported as four hours. Repository and linked Kanban board created privately; planning files committed and 24 issues imported. Stage 01 foundation implementation and local infrastructure verification completed on 16 December 2026 (approximately three hours, candidate-reported). The candidate authorised documentation and merge-commit finalisation. Stage 02 now implements T06, T07 and the T10 database foundation; see the current local tracker and verification evidence below. T05 container/clean-checkout migration reproducibility, authentication, leave workflow and end-to-end QA remain pending. No official company policy, production readiness, legal compliance, cloud deployment or full HR functionality is claimed. Review repository history for secrets, personal data, and recruitment correspondence before making public; submit via the prescribed channel only after candidate confirmation. See [NOTICE.md](NOTICE.md) for evaluation-only permissions.

## Stage 02 database foundation update (18 December 2026)

Local tracker: T06 (custom user), T07 (synthetic seed), T10 (leave models) implemented with earlier PostgreSQL verification. Targeted role remediation is complete: accounts.0002_explicit_user_roles applied and all 24 foundation tests passed against PostgreSQL. T05 initial migrations were previously applied; container/clean-checkout reproducibility remains open. T22 documentation updated for remediation. Fresh-clone/container reproducibility remains pending. Remote issues were not updated. Original planning evidence above is preserved.

Decision D21: use AbstractUser with EMPLOYEE/MANAGER roles and protected manager references. Ordinary account creation must explicitly specify EMPLOYEE or MANAGER; there is no model-field default. A custom Django UserManager defaults only create_superuser/acreate_superuser to MANAGER, keeping createsuperuser usable. Explicit superuser roles still undergo the same assignment validation. Application roles do not set is_staff or is_superuser; Django retains its independent permission semantics. Seed accounts already specify their roles. The forward migration 0002_explicit_user_roles changes the manager and removes the field default without rewriting initial migrations or changing existing records. User save performs full model validation. Cross-row role checks cannot be expressed as ordinary database CHECK constraints; bulk updates bypass model validation and must not be used for assignment changes.

Decision D22: request/date aggregates are computed, not stored. Cancellation overrides displayed status. Empty or partly decided requests report Pending. A shared 500-character comment stores rejection reasons or optional approval comments. Protected foreign keys retain referenced accounts and requests. No application models are registered in admin and no deletion endpoints are exposed.

Decision D23: leave model clean/full_clean validates ownership, reviewer role and required explanations; callers must call full_clean before saving. Database constraints enforce date uniqueness, category/duration validity and decision metadata shape. Atomic creation with at least one date, consecutive dates, overlap, retrospective rules, manager team authorization, immutable final decisions and cancellation transitions remain business-service work. No triggers or premature workflow APIs were added.

### Reproduce locally

Install the locked backend dependencies first (`cd backend` then `uv sync --locked`). The invoking interpreter must have the project's Python version, Django and psycopg dependencies installed. From repository root on Windows:

```powershell
backend/.venv/Scripts/python.exe scripts/django-local.py migrate
backend/.venv/Scripts/python.exe scripts/django-local.py check
backend/.venv/Scripts/python.exe scripts/django-local.py makemigrations --check --dry-run
backend/.venv/Scripts/python.exe scripts/django-local.py test accounts leave_requests --noinput
backend/.venv/Scripts/python.exe scripts/django-local.py seed_assessment --password 'ELMS-Synthetic-2026!'
```

On Linux/macOS use `backend/.venv/bin/python scripts/django-local.py check` (and the same Django arguments above). With the backend virtual environment activated on any platform, use `python scripts/django-local.py check`. From any other working directory, pass the absolute path to the helper and use the activated interpreter, for example `python /path/to/repository/scripts/django-local.py check`.

The helper uses `sys.executable`, resolves the repository and backend relative to `__file__`, runs Django from the backend directory and propagates its exit code. It requires an existing PostgreSQL server reachable at `127.0.0.1`, the configured database/user/password, and `DJANGO_SECRET_KEY`. Tests additionally require permission to create a test database. It deliberately forces the loopback host for the local workflow; `POSTGRES_PORT` defaults to `5433`. It does not start PostgreSQL. Use Compose commands directly inside containers.

The optional root `.env` supports UTF-8 (including BOM), blank lines, full-line `#` comments, and one `KEY=value` assignment per line. Keys use letters/digits/underscores and cannot start with a digit. Surrounding whitespace is trimmed; matching single/double quotes are removed and preserve whitespace inside. Values are literal: embedded `=` and `#` are retained, with no inline comments, escape processing, variable interpolation, `export` prefix or multiline values. Malformed keys/assignments and unmatched opening quotes fail with a line number without printing values. Existing process environment values take precedence; the first duplicate file key wins. No dotenv dependency was added. Docker Compose has no source mount: rebuild the backend image before using `docker compose run --rm backend python manage.py seed_assessment --password 'ELMS-Synthetic-2026!'` with newly added code. Docker was unavailable in the execution session; container execution was not verified.

Synthetic assessment accounts: manager01 manages employee01 and employee02; manager02 manages employee03 and employee04. Initial password for all six: `ELMS-Synthetic-2026!`. These are synthetic demonstration credentials only. Repeat seeding leaves passwords and existing accounts unchanged; unexpected account details abort the transaction.

Historical initial Stage 02 verification (before remediation): migration history initially showed every built-in migration unapplied. Generated and reviewed both initial migrations, applied all migrations successfully to the configured PostgreSQL development database, and showmigrations showed every migration checked. Django check: zero issues. makemigrations --check --dry-run: no changes. Seven PostgreSQL model tests passed, covering authentication/custom model, assignments, protected references, unique dates, metadata, totals/status and seed repeatability. An initial seed test exposed blank-password validation; fixed by using an unusable placeholder before set_password, then reran successfully. Seed execution created six accounts; second execution left six unchanged. No data/volumes were removed. Codex implemented and executed these checks; effort not recorded. API/frontend and end-to-end QA remain pending.


### Stage 02 targeted pre-commit remediation (18 December 2026)

The portable utility and explicit-role changes above address the assessed findings. Foundation coverage now includes self-management, manager assignment shape, invalid/missing roles, role changes with assigned employees, superuser command/manager creation and independent permission flags. Leave tests cover empty aggregates, pending/final mixtures, morning half days, protected reviewers, database choice constraints, required explanation/rejection text and 500/501-character boundaries. Seed tests check exact teams, preservation of existing password hashes and rollback after a late conflicting account. No API/service workflow rules were added.

Current execution evidence: PostgreSQL initially refused connections; after the candidate started Docker, the local database became reachable. The following checks then completed successfully:

| Command / check | Actual result |
|---|---|
| `python scripts/django-local.py check` | Zero system-check issues; also passed when invoked from `scripts/` |
| `python scripts/django-local.py makemigrations accounts --name explicit_user_roles` | Created forward migration `0002_explicit_user_roles`; initial migration files unchanged |
| `python scripts/django-local.py migrate` | `accounts.0002_explicit_user_roles... OK`; existing records retained |
| `python scripts/django-local.py makemigrations --check --dry-run` | No changes detected; successful database-history check after startup |
| `python scripts/django-local.py showmigrations accounts leave_requests` | Both accounts migrations and leave_requests initial migration marked applied |
| `python scripts/django-local.py test accounts leave_requests --noinput` | 24 tests passed in 12.276 seconds against PostgreSQL; test database cleaned up |
| `python scripts/django-local.py seed_assessment --password 'ELMS-Synthetic-2026!'` (twice) | Each run: 0 created, 6 unchanged; exact mappings, password preservation and conflict rollback also covered by tests |
| Utility parser smoke checks | BOM, comments, quoted literals, environment precedence, duplicate keys and malformed input checks passed |
| Git/content review | Diff whitespace checks passed; tracked and untracked Stage 02 files reviewed for unintended changes, private secrets and generated artifacts |

Commands used the installed `backend/.venv/Scripts/python.exe` interpreter on Windows. Git checks used a command-scoped `safe.directory` override for the sandbox ownership mismatch; global Git configuration was unchanged. Windows invocation was exercised from multiple directories. Linux/macOS portability is implemented using standard-library paths and the invoking interpreter but has not been executed on those systems. Stage 02 container-image verification and clean-checkout verification remain outstanding; starting the existing database container is not full Docker verification. No files were staged, committed or pushed.
