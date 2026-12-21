# Employee Leave Management System (ELMS)

ELMS is a responsive web application that replaces informal time-off messages with a traceable Employee → Manager → Employee workflow. Employees, including smartphone-first field technicians, plan leave and inspect saved outcomes. Managers review only their assigned team. The scope prioritizes correct transactions, privacy and reproducible local execution.

This is an independent recruitment-assessment project, not an official Grubbs product. Leave rules are candidate-defined assumptions, not company policy, legal entitlements or payroll rules. Technical development is frozen. The reviewed implementation is integrated into `main` via [PR #28](https://github.com/fxrhxxn/employee-leave-management-system/pull/28), merge commit `c7f046929a34f37b20d963d445b46ed92d8df5c4` (21 December 2026). Final main-branch fresh-checkout verification passed on the developer's Windows/Docker computer (21 December 2026); public repository and project-board access also passed in a signed-out browser. The assessment is ready for the candidate to submit through the prescribed channel.

The handover includes ten application screenshots in [docs/screenshots/](docs/screenshots/), captured on 21 December 2026 with synthetic assessment accounts. See [Visual demonstration](#visual-demonstration) for the complete employee-to-manager workflow.

## Contents

- [Implemented functionality](#implemented-functionality)
- [Technology stack](#technology-stack)
- [Architecture and organization](#architecture-and-organization)
- [Business rules](#business-rules)
- [Installation and execution](#installation-and-execution)
- [Synthetic accounts and walkthrough](#synthetic-accounts-and-walkthrough)
- [Visual demonstration](#visual-demonstration)
- [Testing and verification](#testing-and-verification)
- [Defects and retesting](#defects-and-retesting)
- [Development history and decisions](#development-history-and-decisions)
- [Assessment coverage and limitations](#assessment-coverage-and-limitations)
- [Effort and AI assistance](#effort-and-ai-assistance)
- [Historical planning baseline](#historical-planning-baseline)
- [Manual QA evidence](#manual-qa-evidence)
- [Historical clean-checkout evidence](#historical-clean-checkout-evidence)
- [Repository usage and copyright](#repository-usage-and-copyright)

## Implemented functionality

| Area | Implemented behavior |
|---|---|
| Authentication | Username/password login, Django sessions, restoration/logout; Employee/Manager interfaces with backend role, ownership and team checks |
| Dashboards | Own/current-team all-time request counts and approved-day totals; manager team-member count; these are not entitlement balances |
| Employee planning | Month/week calendar, single-date/range selection, Full/AM/PM, reasons, draft assignment/edit/unassign, totals and grouped final review |
| Submission/history | Atomic batch submission, paginated own history, request details and persisted calendar outcomes |
| Manager workspace | Request table/calendar, employee/category/status filters, 20-item list pagination and retained table/calendar state when switching views |
| Review | Date-level approval/rejection, required rejection reasons, optional approval comments, draft approve-all/reject-all shortcuts, atomic confirmation and partial approval |
| Cancellation | Owner-only cancellation of entirely pending requests, optional reason, retained history, released slots and conflict refresh recovery |
| Availability | Advisory other-team-member approved slots on matching dates, including approved portions of mixed requests; no employee explanations exposed |

Drafts are memory-only. Public registration, password reset, notifications, balances/payroll, native mobile, offline submissions and manager leave applications are outside scope.

## Technology stack

Versions come from manifests, lockfiles and container definitions, not a claim about latest upstream releases.

| Technology | Configured/resolved version | Purpose and rationale |
|---|---|---|
| Next.js / React / React DOM | 16.5.2 / 19.3.1 / 19.3.1 | App Router, interactive responsive UI and same-origin API forwarding |
| TypeScript | Lockfile 5.9.3; manifest `^5` | Typed props/API contracts, complemented by runtime response validation |
| Tailwind CSS | 4.3.3 | Utility styling alongside global CSS and shared UI primitives |
| Python / Django | Container 3.12.16 / 5.2.20 | ORM, migrations, password/session infrastructure and transactions |
| Django REST Framework | 3.18.3 | API parsing, serializers, permissions and responses |
| PostgreSQL / psycopg | Container 17.12 / 3.3.10 | Relational persistence, constraints, row locks and snapshot queries |
| Node.js / npm | Container 26.13.0 / 12.2.3 | Frontend runtime and lockfile-based installation |
| uv | Container 0.13.7 | Locked Python dependency installation |
| Docker Compose | Historical verification: v5.8.1 | Three-service environment, health ordering and persistent named storage |
| ESLint | 9.39.5 | Static checks; historical pin resolved plugin peer compatibility |

The Dockerfiles pin runtime/tool versions; `frontend/package-lock.json` and `backend/uv.lock` pin resolved dependencies. UI configuration includes shadcn/Radix tooling. Git/GitHub provide incremental history, issues and pull requests.

## Architecture and organization

```mermaid
flowchart LR
    Browser[Desktop or mobile browser] -->|localhost:3000| Frontend[Next.js frontend]
    Frontend -->|same-origin /api forwarding| Backend[Django REST API]
    Backend -->|ORM and transactions| DB[(PostgreSQL)]
    DB --- Volume[Named postgres_data volume]
```

Next.js forwards `/api/` to `http://backend:8000` in Compose or loopback port 8000 locally. Django owns authorization, validation, transactions and persistence. Trailing slashes align routes. Session cookies are HttpOnly/SameSite=Lax; CSRF covers anonymous login and authenticated mutations. Login rotates CSRF state; clients obtain current tokens for mutations. User-data responses disable caching. Frontend routing is supplementary, not the authorization boundary.

Compose starts `db`, then `backend` after database health, then `frontend` after backend health. The frontend has no healthcheck. Migrations and seeding are explicit. The named database volume survives normal shutdown/recreation.

```text
frontend/src/app/           App Router URLs/layouts and global CSS
frontend/src/features/      auth, workspace, dashboard, employee, manager, leave
frontend/src/components/    compatibility exports and shared ui primitives
frontend/src/lib/           auth transport, utilities and leave compatibility exports
backend/accounts/          unified user model, sessions, permissions, seed command
backend/leave_requests/    models, serializers, views, services, queries and tests
backend/config/            settings and root URLs
scripts/django-local.py    local environment-loading helper
compose.yaml              local three-service execution
```

Feature components own presentation; focused list/detail hooks own substantial state/effect workflows. Calendar helpers, types and API handling are colocated while draft state stays in the calendar. Compatibility exports, including `LegacyCreate`, preserve original import paths. Django services own business transactions; query helpers preserve evaluation timing and response snapshots. App/model/migration identities remain intact.

[AGENTS.md](AGENTS.md) and [.editorconfig](.editorconfig) document conventions, UTF-8 and indentation. Shared theme/responsive/cascade-dependent selectors remain global: CSS Modules were **not** implemented.

### API overview

| Route family | Purpose |
|---|---|
| `/api/auth/csrf/`, `login/`, `me/`, `logout/` | Token issuance, login, identity and logout |
| `/api/employee/leave-requests/` | Own listing/submission and detail by ID |
| Employee request `batch/`, `calendar/`, `{id}/cancel/` | Grouped submission, calendar and cancellation |
| `/api/manager/leave-requests/` | Team list/detail; `{id}/review/`, `{id}/availability/`, `calendar/` |
| `/api/manager/employees/` | Scoped filter options |
| `/api/employee/dashboard/`, `/api/manager/dashboard/` | Scoped summaries |

Errors distinguish validation (400), anonymous (401), forbidden/CSRF (403), unavailable objects (404) and conflicts (409). Strict serializers reject ownership/status overrides; pagination links remain relative. [API contracts](docs/stage-04a-api.md) retain payload details and historical notes; later calendar/cancellation sections supersede early “unimplemented” statements.

## Business rules

| Rule | Implemented constraint |
|---|---|
| Identity/team | One role per user; each employee has one manager; own/current-team access only |
| Categories | LOCAL, SICK, ABSENCE, OTHER; Other/Absence require nonblank explanation |
| Dates | Each generated request has 1–90 unique consecutive calendar dates; today, weekends and holidays count |
| Retrospective | Mauritius local date; Local/Other cannot be past; Sick/Absence may start at today minus 30 days inclusive and span into the future |
| Duration/text | FULL = 1; AM/PM = 0.5; backend decimal totals authoritative; explanations/comments/cancellation reasons max 500 characters |
| Overlap | Pending/approved non-cancelled slots block intersecting slots for the same employee; FULL conflicts with either half; opposite halves compatible |
| Batch | 1–180 assignments grouped by category, exact explanation and consecutive dates; groups over 90 dates fail; any error rolls back the entire batch |
| Review | Entirely pending requests only; exactly one decision per date; nonblank reason for each rejection; all decisions saved atomically |
| Immutable outcomes | Managers cannot change dates/durations or revise final decisions |
| Status | Cancellation takes precedence; pending dates yield Pending; all approved/rejected yield that status; mixed final outcomes yield Partially approved |
| Cancellation | Owner only, entirely pending nonempty request; optional reason/timestamp/history retained; no deletion; slots released |
| Totals | Approved portions of mixed requests count; cancelled requests contribute zero; no entitlement enforcement |

Employee-first PostgreSQL locking serializes submission/review/cancellation. Single-statement response snapshots keep metadata and date decisions consistent. Tests cover races and read interleavings. Direct database writes bypass service guarantees. Calendar reads cover 1–42 dates; whole-request status is calculated before visible-window clipping.

## Installation and execution

### Prerequisites and fresh checkout

Use Git, Windows PowerShell and Docker Desktop with Linux containers and a working Compose plugin. Historical verification used Docker Engine 29.10.2/Compose v5.8.1 on Windows. Containers install pinned runtimes; host Node/Python are optional. Ports 3000, 8000 and 5433 must be free. Separate projects isolate networks/volumes, not fixed host ports.

```powershell
git clone https://github.com/fxrhxxn/employee-leave-management-system.git
Set-Location employee-leave-management-system
git switch main
Copy-Item .env.example .env
```

`main` contains the reviewed implementation. Fresh-checkout execution at `9b113219fa96eebcf7442d33cf5d7a238068657f` passed on 21 December 2026. The candidate authorized public publication after final review; both the repository and project board are now public, and signed-out access passed (see verification below).

For a **fresh** `.env` only, generate distinct secrets without printing them:

```powershell
$elmsRandom = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$elmsKeyBytes = New-Object byte[] 48
$elmsPasswordBytes = New-Object byte[] 48
$elmsRandom.GetBytes($elmsKeyBytes)
$elmsRandom.GetBytes($elmsPasswordBytes)
$elmsRandom.Dispose()
$elmsConfig = Get-Content -Raw .env
$elmsConfig = $elmsConfig -replace '(?m)^DJANGO_SECRET_KEY=[^\r\n]*', ('DJANGO_SECRET_KEY=' + [Convert]::ToBase64String($elmsKeyBytes))
$elmsConfig = $elmsConfig -replace '(?m)^POSTGRES_PASSWORD=[^\r\n]*', ('POSTGRES_PASSWORD=' + [Convert]::ToBase64String($elmsPasswordBytes))
[IO.File]::WriteAllText((Join-Path (Get-Location) '.env'), $elmsConfig, (New-Object Text.UTF8Encoding($false)))
Remove-Variable elmsConfig, elmsKeyBytes, elmsPasswordBytes
```

Do not rerun replacement on an initialized environment or replace database credentials for an existing volume. `.env` is ignored; never publish it.

| Variable | Local example/default |
|---|---|
| `DJANGO_SECRET_KEY` | Generated secret, required |
| `DJANGO_DEBUG` | Example `1`; Compose fallback `0`; local assessment only |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1`; Compose adds `backend` |
| `DJANGO_CSRF_TRUSTED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` |
| `DJANGO_SECURE_COOKIES` | `0` for local HTTP; production HTTPS requires secure configuration |
| `POSTGRES_DB`, `POSTGRES_USER` | `elms`, `elms_user` |
| `POSTGRES_PASSWORD` | Independently generated database secret |
| `POSTGRES_HOST`, `POSTGRES_PORT` | Local `127.0.0.1`, `5433`; Compose backend uses `db`, `5432` |
| `API_INTERNAL_URL` | Compose frontend: `http://backend:8000`; local fallback: loopback port 8000 |
| `NEXT_TELEMETRY_DISABLED` | Compose frontend sets `1` |

Shell environment variables override Compose `.env`. During verification, VS Code `python.terminal.useEnvFile` injected variables; disabling it and opening a fresh terminal resolved the issue. Inspect variable names without exposing values and remove unintended overrides. Prefer `docker compose config --quiet` to sharing expanded configuration.

### Build, initialize and verify

```powershell
docker compose config --quiet
docker compose build backend frontend
docker compose up -d --wait
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py seed_assessment --password 'ELMS-Synthetic-2026!'
docker compose ps
curl.exe -i http://localhost:3000/api/health/
```

Migrations and seeding do **not** run automatically. Backend health does not prove schema initialization. Expected service state: database/backend healthy, frontend running. Open `http://localhost:3000/login/`; direct backend health is `http://localhost:8000/api/health/`. PostgreSQL is bound to loopback port 5433. Use one browser hostname consistently; localhost and 127.0.0.1 have separate host-only cookies.

Repeat seeding creates missing accounts, leaves matching accounts/passwords unchanged and aborts atomically on unexpected account details. It does not populate leave history. Docker has no source bind mounts: rebuild images after code changes.

### Shutdown, restart and optional reset

```powershell
# Normal shutdown preserves the named database volume.
docker compose down
# Start again with the same project and .env.
docker compose up -d --wait
# Or restart existing services.
docker compose restart
```

**Optional destructive reset:** the following deletes this project's database volume and all accounts/leave records. Only use on an intentionally disposable environment after checking project ownership, then repeat startup, migrations and seeding. This is not normal shutdown.

```powershell
docker compose down --volumes
```

## Synthetic accounts and walkthrough

Initial password for all six: **`ELMS-Synthetic-2026!`**. This is a documented synthetic assessment password, not an environment secret. The seed command accepts the supplied password; it does not hard-code or overwrite existing passwords.

| Username | Role | Assignment |
|---|---|---|
| manager01 | Manager | employee01, employee02 |
| manager02 | Manager | employee03, employee04 |
| employee01 | Employee | manager01 |
| employee02 | Employee | manager01 |
| employee03 | Employee | manager02 |
| employee04 | Employee | manager02 |

1. Sign in as `employee01`, inspect the dashboard and open **Request leave**. Select unused future dates using the calendar or range fields.
2. Configure category, Full/AM/PM and required reason. Assignments remain drafts; edit/unassign, review totals, then **Submit Request** and confirm. Create separate requests for approval and rejection.
3. Log out and sign in as `manager01`. Open pending requests; filter by employee/category if useful. `manager02` cannot review this employee's requests.
4. Approve every date in the first request and confirm the final save. Shortcuts only change drafts.
5. Reject every date in the second request with reasons and confirm. Missing rejection text blocks saving.
6. Sign back in as `employee01`; refresh history/details and verify persisted statuses, dates, comments and totals.
7. Demonstrate partial approval with a multi-date request and mixed decisions. Demonstrate cancellation with a separate entirely pending request: history remains and slots are released. Finalized requests cannot be cancelled.

These demonstrations create records; use synthetic data. Inspect history before retrying an uncertain submission. Advisory availability informs review but never automatically decides it.

## Visual demonstration

Developer-supplied desktop screenshots captured on 21 December 2026 using synthetic assessment accounts and demonstration requests. These show the local application, not a separate execution of the final isolated main-branch QA suite. Dashboard counts are illustrative snapshots; the recorded test results and limitations remain in [Testing and verification](#testing-and-verification). The sign-in screenshot is cropped to exclude the browser toolbar and personal profile icon; the other captures are unchanged.

| Screenshot (full resolution) | What it shows |
|---|---|
| [Sign-in](docs/screenshots/01-login.webp) | Empty username/password form for pre-created accounts. |
| [Employee dashboard](docs/screenshots/02-employee-dashboard.webp) | Own all-time request counts and approved-day total, not entitlement balances. |
| [Employee request history](docs/screenshots/03-employee-requests.webp) | Saved request statuses, date ranges and requested/approved durations. |
| [Employee leave planner](docs/screenshots/04-leave-calendar.webp) | Month calendar with weekday labels, range controls and saved outcomes. |
| [Assign leave](docs/screenshots/05-assign-leave.webp) | One date-selection dialog with category, duration and reason. |
| [Confirm complete leave draft](docs/screenshots/06-confirm-submission.webp) | Grouped request preview and category/day totals before submission; Local morning totals 0.5 day. |
| [Manager dashboard](docs/screenshots/07-manager-dashboard.webp) | Team-member count, request status counts and approved-day total. |
| [Manager pending requests](docs/screenshots/08-team-requests.webp) | Team-scoped table with employee/category/status filters; request #9 is pending. |
| [Manager request review](docs/screenshots/09-manager-review.webp) | Pending morning request #9, advisory team availability, decision controls and draft bulk shortcuts. |
| [Saved approval](docs/screenshots/10-approved-request.webp) | Request #9 approved for 0.5 day, reviewer metadata and read-only final outcome. |

**Employee leave planner**

![Employee month calendar with weekday headers, date-range controls, and saved leave outcomes](docs/screenshots/04-leave-calendar.webp)

**Saved manager approval**

![Manager request detail showing a saved half-day approval, reviewer metadata, and read-only state](docs/screenshots/10-approved-request.webp)

## Testing and verification

With initialized Compose services, from the repository root:

```powershell
docker compose exec backend python manage.py check
docker compose exec backend python manage.py makemigrations --check --dry-run
docker compose exec backend python manage.py migrate --check
docker compose exec backend python manage.py test accounts leave_requests --noinput
```

Tests use Django's isolated test database; the PostgreSQL role needs permission to create it. They do not reset application data. For host-side frontend checks with matching Node/npm:

```powershell
Push-Location frontend
npm ci
npm run lint
npx --no-install tsc --noEmit --incremental false
npm run build
Pop-Location
```

| Evidence stage | Recorded result |
|---|---|
| Stage 05C.3 independent review | System/migration checks passed; **98/98 tests in 32.433 seconds**; isolated test database destroyed; frontend lint/types/build passed |
| Initial sandbox attempt | Installed Mauritius timezone-data access denied; identical suite passed outside sandbox without weakened tests/configuration |
| Stage 05C.1 post-refactoring | 98 tests in 38.950 seconds; frontend lint/types/build passed |
| Stage 05C.3A corrections | Lint/types/build passed, 12/12 static pages; 88 source files decoded as UTF-8 with zero remaining U+FFFD; four lines matched baseline; whitespace check passed |
| Targeted suites | Overlap full suite; 15 enhancement tests are not 15 additional unique tests |
| Stage 06A.2 documentation | Repository/configuration and Markdown/Git checks only; no new runtime validation claimed |
| Stage 06B final integration (21 December 2026) | Live GitHub branch/diff/PR and authenticated project board checked; reviewed 72-file inventory and representative authorization/transaction/state paths; README blob matched the developer upload; three malformed U+0096 range dashes corrected in the supplementary API document (no executable changes); merge confirmed; feature head compared to merged main with zero file differences. No new CI or Docker test result claimed. |
| Stage 06C final main checkout (21 December 2026) | Developer terminal evidence: fresh clone, isolated Docker build/migrate/seed, 98/98 in 16.591 seconds, HTTP 200/401, restart/recreation and original restoration; developer confirmed all nine browser checks and persisted outcomes after recreation. |
| Final visual evidence (21 December 2026) | Ten developer-supplied desktop screenshots added to [docs/screenshots/](docs/screenshots/) in [commit `958f2b5`](https://github.com/fxrhxxn/employee-leave-management-system/commit/958f2b502acbb8b15044d957731ecea7e99caa8a). They illustrate the employee and manager workflows with synthetic data; not additional QA executions. Documentation only. |

Coverage includes boundaries, roles, ownership/team isolation, CSRF, seeding, rollback, overlap/review/cancellation concurrency and response snapshots. Static/build checks do not establish visual equivalence. The substantive 20-case manual table is retained below.

### Post-refactoring and final correction verification

Stage 05C.2: developer-reported rebuilt Docker/backend verification, preservation of existing records, both role interfaces and **all 23 targeted browser regression checklist items passed**, with no visual/functional regressions reported. This is distinct from the original 20 QA cases. Itemized execution records were not supplied here; no checklist identifiers or per-item observations are invented.

On 21 December 2026 the developer confirmed successful `docker compose build frontend`, `docker compose up -d --no-deps frontend` and `docker compose ps`, supported by terminal output: frontend rebuilt/running, backend/PostgreSQL healthy. Codex did not independently execute that Docker verification or observe the following browser checks.

| ID | Final check | Expected result | Developer-reported actual | Status |
|---|---|---|---|---|
| FC01 | Date/duration separators | Correct middle dot (`·`) | As expected | Pass |
| FC02 | Reviewer metadata | Correct middle dot (`·`) | As expected | Pass |
| FC03 | Manager review totals | Correct separators in undecided counts/approved-day totals | As expected | Pass |
| FC04 | Inspected interface text | No unexpected replacement characters visible | As expected | Pass |
| FC05 | Existing request-detail functionality | Functionality unchanged | As expected | Pass |

These five developer-reported checks are separate from the 23-item checklist and automated source inspection.

### Final main-branch verification — 21 December 2026

**Result: Pass for the documented local assessment verification.** Final fresh clone from `main` at `9b113219fa96eebcf7442d33cf5d7a238068657f` (`c7f0469` integration plus README-only update); tested by the developer in a new checkout/Compose project `elms-final-main` on the existing Windows PowerShell/Docker Desktop computer. Evidence: developer-supplied terminal outputs and explicitly confirmed browser results; ChatGPT reviewed those outputs and GitHub state but did not execute Docker or observe the browser tests. Later handover changes are documentation-only.

| Verification | Actual result | Evidence/status |
|---|---|---|
| Clone, environment and configuration | Correct `main` commit, clean Git tree; inherited environment-variable check clear; fresh independent secrets generated in ignored `.env`; Compose configuration validated | Developer terminal, Pass |
| Fresh builds | PostgreSQL 17.12 pulled; `docker compose build --pull --no-cache backend frontend` succeeded in 84.2 seconds (both images Built); dependency-installation layers rerun | Developer terminal, Pass |
| Isolated startup and volume | New project/network and `elms-final-main_postgres_data`; mount verified; PostgreSQL/backend healthy, frontend running; other volumes preserved | Developer terminal, Pass |
| Database initialization | All 21 migrations applied, `migrate --check` passed, `makemigrations --check --dry-run` no changes, system checks zero issues; initial users/requests/dates 0/0/0 | Developer terminal, Pass |
| Repeatable seed | 6 created / 0 unchanged on first execution; 0 created / 6 unchanged on second; four employees and two managers verified with the documented assignments | Developer terminal, Pass |
| Automated regression | 98 tests discovered and **98/98 passed in 16.591 seconds**; isolated test database created and destroyed | Developer terminal, Pass |
| Proxied API | Health HTTP 200/status ok; anonymous `/api/auth/me/` HTTP 401 | Developer terminal, Pass |
| Browser workflow | All nine checks confirmed: employee01 sign-in, two single-date requests (Local Full day and Sick half-day), sign-out/manager01 sign-in, both requests visible, approve first/reject second with reason, sign back in as employee01, both saved outcomes/durations/reason visible | Developer-reported 9/9 Pass |
| Restart and container recreation | Before restart 2 requests/2 leave dates; after restart 2/2; after `down` (without volume deletion) and `up` 2/2. Proxied health HTTP 200 after both operations. Developer separately confirmed approval, rejection and rejection reason visible in browser after recreation | Developer terminal + browser confirmation, Pass |
| Restoration | Final containers stopped; all three volumes retained. Original containers started without rebuild/recreation; original mount `employee-leave-management-system_postgres_data` verified. Original 8 requests/14 dates unchanged; HTTP 200/status ok; Git trees clean | Developer terminal, Pass |

The final checkout reruns the same existing 98-test suite, not 98 additional unique tests. No fresh frontend lint/type/production-build run, independent second machine evaluation, exhaustive browser/accessibility audit or CI run is claimed at this stage; earlier verified results are retained. Docker containers run development servers, not a production deployment. No new application defect reported in this round. Public access has now been separately verified. Do not publish local `.env`, test data, or recruitment correspondence.

### Final publication and external-access verification — 21 December 2026

Following the candidate's explicit approval, the repository and linked project board were changed to Public. ChatGPT verified both visibility settings and opened each of the following pages in a separate signed-out GitHub browser: the [repository and rendered README](https://github.com/fxrhxxn/employee-leave-management-system), [project board](https://github.com/users/fxrhxxn/projects/1), [merged PR #28 and review record](https://github.com/fxrhxxn/employee-leave-management-system/pull/28), and [final tracker issue #22](https://github.com/fxrhxxn/employee-leave-management-system/issues/22). All four pages rendered without authentication. The board displayed 23 Done and one In progress (T24). No actual assessment submission is claimed.

Before publication, a targeted disclosure review inspected the tracked tree, five branches, 29 commits reachable from the then-current main, 119 unique changed filenames, available patches and issue/PR descriptions. No private `.env`, confidential recruitment document or selected credential-pattern match was found in the inspected material. Some binary/oversized patches were unavailable; this was not an exhaustive secret/history audit. Synthetic assessment credentials are intentionally documented. Final technical evidence is in the preceding section. Subsequent changes are documentation-only.

## Defects and retesting

| Problem | Resolution | Verification / remaining limit |
|---|---|---|
| Shell variables override `.env` | Disable VS Code injection, new terminal, remove unintended overrides | Developer confirmed variables absent and startup working |
| PowerShell inspect quoting | JSON inspection with `ConvertFrom-Json` | Historical volume isolation inspection succeeded |
| Port 5433 occupied | Identify project and stop conflicting containers without deleting volumes | Original services/counts restored |
| Frontend shutdown exit code 1 | Cause not established | Later startup/API succeeded; **not resolved** |
| Internal-host pagination / mixed response snapshots | Relative links and one-statement snapshots | Stage 04A 74-test suite and targeted snapshot/pagination checks passed |
| Unproven lock contention in tests | Verify PostgreSQL blocking PIDs before release | Concurrency regressions passed |
| Narrow workspace / manager cards | Remove width cap; semantic table with internal scroll | Static/build checks; later responsive QA reported |
| Cancellation 409 recovery/focus | Refresh-only retry without repeating POST; focus surviving heading | Node regression checks, backend tests and later reported QA |
| Four corrupted separators | Exact U+00B7 restoration from `a848e0e` | UTF-8/baseline checks, frontend checks and FC01–FC05 passed |
| Stale README runtime status | Attribute completed developer verification separately | Stage 05C.3A correction accepted; consolidated here |

Earlier corrections included explicit role validation, repeatable seed safeguards, session-restoration loading feedback and removal of build-time external font downloads. Full chronological evidence remains in the immutable historical README linked below; these are not newly executed checks.

## Development history and decisions

[Project tracker](https://github.com/users/fxrhxxn/projects/1) · [Initial dated board transcription](docs/evidence/planning/2026-12-16-initial-board.csv). Initial capture: 24 tasks; T01/T02 In review, T03 Ready, 21 Backlog. It is a dated transcription, not a native export or current board snapshot. On 21 December 2026, all 24 issues were reconciled with historical implementation and QA evidence; initially 21 were closed/Done and three release-gate tasks remained open. T22 and T23 were closed after final main-checkout verification. The public board was verified in a signed-out browser with **23 Done and one In progress** (T24). T24 remains open until the candidate actually submits the assessment. Optional enhancements are explicitly deferred where applicable.

| Stage | Local Git evidence |
|---|---|
| 00–01 plan/foundations | Original plan/export; PR #25 merge `676e096` |
| 02 models and seed | `89ec234` |
| 03 authentication | `4370b34`; PR #26 merge `d3ec1e1` |
| 04A transactional APIs | `4bb39cf` |
| 04B calendars/workflows | `d8a29f2` |
| 04C cancellation/dashboard/availability | `6cd8a9f` |
| 05A QA / 05B reproducibility | `17c03fc` / `5b92cd4` |
| 05C formatting/refactor/evidence | `a848e0e`, `9a64c7e`, `79376d4`; PR #27 merge `d2ecfe2` |
| 06A documentation | Consolidation `a811d5f`; anchored PowerShell replacements verified |
| 06B integration | API documentation range-dash correction `37c0411`; PR #28 merge `c7f0469` |
| 06C final verification | Fresh clone at `9b11321`; 98 regression tests, nine browser checks, post-recreation browser confirmation and isolated persistence/restoration passed (developer evidence) |

[PR #25](https://github.com/fxrhxxn/employee-leave-management-system/pull/25), [PR #26](https://github.com/fxrhxxn/employee-leave-management-system/pull/26), [PR #27](https://github.com/fxrhxxn/employee-leave-management-system/pull/27) and [PR #28](https://github.com/fxrhxxn/employee-leave-management-system/pull/28) are merged. PR #28 includes an [AI-assisted review record](https://github.com/fxrhxxn/employee-leave-management-system/pull/28#pullrequestreview-6445991015) explicitly attributed to ChatGPT, prior Codex reviews and candidate-provided QA. The developer personally reviewed and accepted the PR #28 review record on 21 December 2026. The merged PR and its review record were subsequently accessible in a signed-out browser.

The complete pre-consolidation record is preserved in [README at d2ecfe2](https://github.com/fxrhxxn/employee-leave-management-system/blob/d2ecfe27d2b877cb18e00c2ddf1389c29a81536b/README.md), also available locally through `git show d2ecfe2:README.md`. Supplementary QA/traceability/API documents remain historical evidence; earlier pending-state statements do not override this handover. Original task dependencies, priorities, decisions and risks are retained below.

### Later technical decisions

| Decision | Rationale |
|---|---|
| Unified custom user before migrations | One identity with explicit role/manager; avoid later default-user replacement |
| Sessions and same-origin forwarding | Reuse Django password/session/CSRF infrastructure; avoid custom token lifecycle |
| Date-level records and derived status | Preserve each decision/reason without separately mutable aggregate status |
| Employee-first locking | Protect initially empty schedules and serialize writes consistently |
| PostgreSQL named storage/migrations | Preserve records through normal recreation and reproduce schema |
| Calendar batch extension | Deterministic draft grouping with atomic persistence and existing rules |
| Feature colocation/focused hooks | Improve responsibility boundaries while preserving imports/state lifetimes |
| Conservative backend refactor | Retain validated models, transactions, queries and migration identities |
| Global CSS retained | Shared cascade/theme needs separate visual-equivalence work before modularization |
| Optional scope deferred | Prioritize assessment completeness over balances, notifications, native/offline and deployment |

### Independent technical review

Accepted Stage 05C.3 result: **0 Critical, 0 High, 0 Medium, 2 Low findings**. Both Low findings (four separators and README verification discrepancy) were corrected and validated in Stage 05C.3A. Final accepted verdict: **READY TO COMMIT AND PROCEED TO FINALIZATION**. PR #27 subsequently merged into the workflow branch.

This bounded review is not exhaustive security certification, penetration testing or production readiness. It included limited credential-pattern/history-filename inspection, code/baseline review and automated checks; developer browser/Docker evidence is separately attributed.

## Assessment coverage and limitations

| Category | Evidence/status |
|---|---|
| Discovery, priorities, initial plan and risks | Original plan, decisions and dated board retained |
| Separate frontend/API, PostgreSQL, Docker | Source/configuration, historical reproducibility and final main-branch clean-checkout evidence |
| Real auth and backend restrictions | Implemented; regression tests and developer QA |
| Complete approval/rejection workflow | QA-C01/F01/F02/G01, backend tests, historical and final main-branch fresh-checkout browser reports |
| Repeatable data/persistence/setup | Seed tests, historical and final main-branch repeatability/persistence/restoration evidence |
| Manual QA and retesting | 20 scenarios, 23-item collective report, FC01–FC05, final nine-check browser confirmation and defect table |
| Automated checks | Full independent suite 98/98 and frontend validation; final developer Docker rerun 98/98 in 16.591 seconds |
| History/PRs | PRs #25–#28 merged; PR #28 AI-assisted review and main integration verified via GitHub; signed-out public access passed |
| Effort/AI | Developer estimate and responsibilities below |
| Final delivery | README review, integration, final `main` clean checkout and public access verification complete; candidate submission remains pending |

The confidential original brief was not found in the repository and was not independently inspected for this consolidation. Coverage uses repository traceability and developer-supplied requirements. No recruitment PDF/correspondence is copied. [Requirements traceability](docs/requirements-traceability.md) and [QA report](docs/qa-report.md) retain historical mappings/details.

Known limitations and future work:

- Containers run development servers. Production HTTPS/proxy trust, HSTS/redirects, secure cookies, deployment and operational hardening are unverified; login throttling is a production consideration.
- CSS modularization is deferred. Security scanning was limited; no exhaustive secret/dependency-vulnerability or penetration-test certification is claimed.
- Dashboard histories materialize in Python; large datasets need optimization. Team counts and pagination counts use separate snapshots; cross-page consistency during writes is not guaranteed.
- Frontend has no Compose healthcheck. Shutdown exit code 1 remains unexplained despite successful subsequent startup/API use.
- Drafts do not survive full reload. No batch idempotency guarantee/automatic retry; inspect history after uncertain outcomes.
- Collective reports do not establish exhaustive accessibility, screen-reader, browser-matrix or malformed-response coverage. Screenshots/individual fixture logs are not claimed.
- Final `main` clean-checkout verification passed on the existing Windows computer using a fresh clone and independent Compose project/volume. It does not establish independent-machine or Linux-host reproducibility, production readiness, or unauthenticated GitHub access.

## Effort and AI assistance

The developer estimates **approximately 30 hours total**, covering planning, implementation, testing, refactoring, technical review and documentation. This is an overall estimate, not a measured per-stage breakdown.

| Contributor/tool | Role |
|---|---|
| ChatGPT | Requirements analysis, planning, architecture discussion, technical explanations, review coordination, QA planning, documentation guidance and authorized GitHub finalization (issue evidence, PR review/merge and README status updates) |
| Codex | Implementation assistance, formatting/refactoring, automated validation, technical/security review and documentation assistance |
| Developer | Requirements interpretation, architecture/product decisions, authorization, manual tests, Docker verification, generated-change review, Git commits/integration and final responsibility |

The implementation was AI-assisted, not entirely manually written. Executed checks, developer reports and unverified work remain distinguished.

## Historical planning baseline

The following is the original 16 December 2026 plan, not a current implementation status. Calendar and other optional features were subsequently authorized; the plan is intentionally not rewritten.

## Initial scope (MoSCoW)

| Priority | Features |
|---|---|
| Must | Working username/password login/logout; Django sessions and CSRF; 4 employees and 2 managers (2 per manager); separate role landing pages; ownership/team permissions; request creation, history and details; four categories; consecutive ranges and half-days per date; validation and overlap prevention; pending queue and decision history; date-level approval/rejection, reasons, atomic review, partial approval and decision timestamps; responsive desktop/mobile; PostgreSQL, migrations, repeatable seed data and Docker setup; manual QA, traceability and handover |
| Should | Cancel pending request with optional reason; optional approval comments; dashboard request counts and total approved leave days (including approved dates in mixed requests); search/filter; approve-all/reject-all shortcuts; advisory existing approved team leave by AM/PM; critical automated tests |
| Could | Calendar views, optional leave balance tracking (not enforced), extended audit history, CSV export, basic PWA installability and offline error feedback; additional automated tests; optional deployment |
| Won't | Native mobile application, public registration, password changes/reset, changing submitted requests, manager leave applications, notifications, offline submissions, payroll, multi-company, AI-powered recommendations |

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

## Manual QA evidence

All 20 cases were collectively reported as passed by the developer on 20 December 2026. Descriptions and expected results retain intended coverage, not independently observed substeps. No fixture IDs, screenshots or individual logs are invented.

| Scenario | Test description | Expected result | Actual reported result | Status |
|---|---|---|---|---|
| QA-A01 Authentication/session | Open protected URL anonymously; attempt invalid login; sign in E1; refresh and open another tab; visit manager route; logout and revisit protected URL; sign in again | Anonymous gated; generic invalid-login error; session restores correct identity; wrong-role route denied; logout invalidates session; no credential persistence in client storage | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-B01 Calendar selection/assignment | Navigate month/year and week; select single date, forward/backward ranges, double-click; use mobile date fields; assign category/duration/reason; cancel a new modal; inspect network and totals | Monday/calendar boundaries correct; selected dates exact; category required; reason rules clear; assignment is local only; Cancel leaves draft unchanged; no submission POST until final confirmation | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-B02 Draft editing/unassign | Edit AM, inspect prepopulation/title; Save changes; reopen and Unassign; inspect PM/totals; cancel edits; navigate period and trigger same-user session recheck; cancel then confirm Clear entire draft on expendable draft | Edit assigned leave shows Unassign left, Cancel/Save right; only chosen draft removed; PM/unaffected assignments retained; totals/category breakdown update; same-user recheck retains drafts; clear-all confirms; saved records never show local Unassign | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-C01 Batch submit | Inspect final grouped review; dismiss once; confirm once; attempt rapid repeat click; record IDs; reload history/details | One confirmed atomic batch; matching consecutive entries group deterministically; gaps/category/reason differences remain separate; no group exceeds 90 dates; all saved Pending with exact FULL/half-day totals; duplicate click blocked | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-D01 Validation boundaries | Try LOCAL/OTHER past dates; SICK/ABSENCE T−30 then T−31 and valid mixed past/future; today and weekend; required reasons blank/whitespace; text lengths; 90 then 91 dates; use authenticated API if UI prevents invalid input | Category/date/length rules enforced by server; today/weekends valid; inclusive 30-day/90-date/500-char limits; invalid batch saves nothing and explains fields | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-D02 Overlap and batch atomicity | Attempt all intersecting slots against FULL; try AM duplicate and opposite PM; submit mixed valid/conflicting batch; inspect history/calendar | Pending/approved intersecting slots rejected; opposite halves compatible; failed batch creates no requests; no lost draft data; rejected/cancelled slots reusable (also H01) | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-E01 Manager table/calendar | Inspect semantic table; apply each/combined filters and Reset; follow next/previous; switch Calendar/Table; change calendar period; reopen saved entry | One row/request; all columns including Action; pending Review vs processed View; server-side filters and relative links retain filters; counts/range accurate for stable data; calendar state preserved; saved links correct; Status label clear | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-F01 Full approval | Open Review; approve every date; inspect draft; explicitly submit once; reload | Draft makes no persisted change before submit; atomic save; Approved status, full requested/approved totals; reviewer/time/comment retained; final decision read-only | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-F02 Full rejection | Reject without reason and try submit; add reason; explicitly submit; reload | Missing reason blocks save; valid rejection persists atomically; Rejected status, approved 0, explanation retained; date becomes available for resubmission | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-F03 Partial review/shortcuts | Click Approve all then Reject all; inspect network; individually change FULL and AM back to approve; omit PM reason and try save; add reason; cancel final confirmation once, then submit | Shortcuts change draft only; individual edits remain possible; no POST until final confirmation; mandatory rejection reason; all decisions save together; Partially approved with 1.5 approved days out of 2.0 requested | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-G01 Employee persisted outcomes | Reload dashboard/history; open each detail from history and calendar; refresh and open second session/tab | Approved/Rejected/Partially approved status and individual outcomes match persisted manager decisions; exact totals/comments visible; no final-state editing/cancellation; calendar representations remain correct across clipped period | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-H01 Cancellation/resubmission | Open cancel dialog, dismiss; verify unchanged; inspect length validation; cancel with valid optional reason; reload detail/calendar; submit new request on same slot | Dismissal does nothing; max 500 enforced; cancellation retained with timestamp/reason and dates; status/actions update; no delete; same slot successfully resubmits; focus lands on surviving heading/notification | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-I01 Advisory availability | M1 opens E1 target availability; compare rows against E2 persisted outcomes; inspect response; check empty target dates | Only other current-team employees' approved dates appear, including approved portion of partial request; FULL/Morning/Afternoon correct; no requester, outsider, pending/rejected/cancelled or employee explanations; advisory does not block decision | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-J01 Dashboards | Compare dashboard to authorized history/API after each transition; sign into M2/E3; inspect empty employee dashboard | Correct status counts and exact half-day approved totals; partial contributes approved dates only; cancelled contributes zero; no cross-owner/team leakage; zero state readable; all-time and approved-days labels not entitlement; manager UI omission of cancelled tile matches documented contract | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-K01 Role/ownership/team isolation | E2 tries E1 detail/cancel; M2 tries E1 list/detail/review/availability; M1 filters by E3; manager tries employee cancellation with valid CSRF; employee tries manager endpoints; anonymous requests | Inaccessible detail/mutation IDs hidden with 404; wrong-role 403 independent of CSRF; invalid/out-of-team filter 400; anonymous denied; no records changed or private explanations disclosed | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-L01 Responsive layout | At each width inspect dashboard, calendar month/week, table, filters/pagination, details and modal; scroll table; open sidebar/menu | Workspace fills sidebar remainder; no page-level horizontal overflow; wide screens show all table columns including Action without unnecessary scroll; smaller screens scroll table internally with headers retained; controls align, grids wrap, forms/dialogs remain bounded | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-M01 Keyboard/modal accessibility | Tab through navigation/filters/table actions; open assignment/final-review/cancel dialogs; test Escape, Tab/Shift+Tab, dismissal; trigger validation; cancel successfully; use shortcuts and final review confirmation | Named controls, visible focus, logical order; modal focus contained/restored; errors announced; no lost focus after cancel trigger disappears; surviving heading/notification receives focus; all primary actions operable | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-N01 Persistence after Docker restart | Record statuses/comments/timestamps/counts; run `docker compose restart`; wait for `docker compose ps` healthy/running; sign in or restore session; reopen same IDs and dashboards | All three services recover; records/outcomes/cancellation metadata and totals persist through named volume; credentials unchanged; auth remains usable | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-O01 Cancellation/review race | Submit manager review then employee's stale cancel; inspect 409 and subsequent GET; repeat with cancel first then stale manager review; for cancellation conflict block refresh GET, then restore network and Retry refresh; attempt duplicate clicks while updating | Only one final transition persists; employee 409 retrieves current details/status and removes ineligible cancel action; clear conflict message; failed refresh offers GET retry without re-POST; duplicates disabled; manager cannot overwrite cancelled record | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |
| QA-O02 Error/empty/loading/session recovery | Delay/block list/detail/dashboard/availability GETs; retry; expire test session; attempt guarded mutation; in local browser mock unexpected dashboard keys/non-numeric counts; restore normal networking | Loading/error/empty states understandable; recovery works; no duplicate mutation or automatic uncertain POST retry; sign-in restored safely; CSRF failure does not save; malformed counts never create unlabelled tiles or React crash | Developer-reported pass, 20 December 2026; collective round confirmation | Pass |

Sub-scenarios not separately evidenced in that original sign-off: multi-page pagination, every API boundary, malformed-response simulation, valid-CSRF unauthorized mutations, failed conflict-refresh retry, full screen-reader audit, exact viewport measurements and conditional empty fixtures. Backend coverage is not manual evidence.

## Historical clean-checkout evidence

This predates refactoring and is not final main-branch verification.

## Stage 05B.3 reproducibility record - 20-21 December 2026

Baseline independently verified by Codex: expected repository `employee-leave-management-system`, branch `feat/leave-management-workflows`, commit `17c03fc0e6a7864f0f23b42c54db20a0145ed8b4`, clean working tree before documentation edits. This section supersedes historical clean-checkout-pending statements below; earlier planning, decisions and QA evidence remain retained.

Verification used a fresh clone of that branch/commit on the existing Windows computer with PowerShell, Docker Engine 29.10.2, Compose v5.8.1 and PostgreSQL 17.12. This was not an independent machine, Linux host or CI runner. A fresh local `.env` used independently generated secrets. Compose project `elms-clean-checkout` used a separate network and PostgreSQL volume.

### Results and attribution

Terminal-output-supported results below are recorded from the student's supplied verification evidence, not independently executed by Codex in this documentation stage. Build confirmation and browser reports are separately identified.

| Check | Actual result / evidence |
|---|---|
| Build | Student confirmed successful PostgreSQL image pull and uncached frontend/backend builds using `--pull --no-cache`. Detailed build logs were not retained. Backend image `ce4b9b404895`; frontend image `72dbc7595b90`. Compose configuration validation passed (terminal evidence). |
| Isolated startup | Original baseline: 8 leave requests / 14 leave date records. Original containers stopped without deleting volumes. Isolated startup succeeded in approximately 13 seconds; PostgreSQL/backend healthy, frontend running. Docker inspection verified separate volume `elms-clean-checkout_postgres_data` (terminal evidence). |
| Initialization | All 21 committed migrations applied and marked applied; `migrate --check` passed; `makemigrations --check --dry-run` returned `No changes detected`; Django system check found no issues. Initial database: 0 users, 0 requests, 0 date records (terminal evidence). |
| Seeding | First run: 6 created / 0 unchanged; second and third runs each: 0 created / 6 unchanged. All six usernames, roles and relationships verified: manager01 manages employee01/employee02; manager02 manages employee03/employee04 (terminal evidence). |
| Automated tests | 98 discovered, 98 passed in 16.255 seconds; temporary test database created and destroyed; system check clear (terminal evidence). This reruns the existing suite, not 98 additional distinct tests. Earlier Stage 05A.1 results and overlapping 15-test run remain separate historical evidence. |
| Browser workflow | Student-reported Pass: employee authentication and two separate submissions; manager authentication, approval of one and rejection of the other; employee sees both decisions and rejection reason. Student checklist confirmed persisted outcomes after restart. Codex did not independently observe these interactions; no request IDs, screenshots or extra results are claimed. |
| Persistence | Before and after isolated restart: 2 requests / 2 date records. Proxied API health returned HTTP 200 and status ok both times; PostgreSQL/backend healthy, frontend running (terminal evidence). Count equality alone does not establish every field; browser outcome confirmation is student-reported. |
| Restoration | Isolated containers stopped; ports 3000, 8000 and 5433 released. Original containers restarted without rebuild or recreation. Original volume `employee-leave-management-system_postgres_data` verified; counts preserved at 8 requests / 14 date records; proxied health HTTP 200/status ok (terminal evidence). Original application browser verification confirmed by student checklist. Original Git tree clean at `17c03fc` before documentation edits. Isolated containers and volume retained, not deleted. |

Reviewed Compose configuration and Dockerfiles configure healthchecks for PostgreSQL and backend, not frontend: frontend running status is not healthcheck status. Both Dockerfiles run development servers. The reviewed seed command creates missing synthetic accounts, leaves matching accounts unchanged and refuses unexpected existing details; repeat runs do not reset existing passwords.

### Environment issues and troubleshooting

- VS Code `python.terminal.useEnvFile` injected eight application environment variables into PowerShell, potentially overriding Compose `.env` interpolation. Disabling it and opening a fresh terminal resolved the issue; all ten relevant variables were subsequently absent. The workspace settings file was not Git-tracked. For recurrence, inspect relevant variable names without printing secrets, remove unintended shell overrides or open a fresh terminal, then run `docker compose config --quiet` before startup.
- PowerShell quoting caused the initial Docker inspect Go-template command to fail. JSON inspection with `ConvertFrom-Json` resolved the inspection issue.
- Original restoration initially failed because isolated PostgreSQL still occupied host port 5433. Docker port ownership was confirmed, isolated containers stopped, ports released and original startup succeeded. For recurrence, inspect `docker ps` port mappings, identify the owning Compose project and stop its containers before starting the intended project; preserve volumes. Separate projects isolate networks/volumes, not fixed host ports.
- Both frontend containers reported exit code 1 during intentional shutdown. Subsequent startup and API communication succeeded. Exact shutdown cause was not investigated: a non-blocking observation, not a proven application defect or resolved root cause.

This historical verification predates the refactor. Final main-branch clean-checkout results are recorded above. Historical evidence used the existing Windows machine, not an independent machine, Linux host or CI runner; detailed historical uncached build logs were not retained.

## Repository usage and copyright

Copyright © 2026 Hassam Mahomed Farhaan Sede.

All rights reserved in the author's original contributions.

This is an independent candidate submission for a software engineering recruitment assessment. Grubbs Digital Ltd is granted non-exclusive permission to access, clone, install, execute, test and review the project for recruitment evaluation purposes.

Except as permitted by applicable law, GitHub's Terms of Service or applicable third-party licences, no additional permission to reproduce, redistribute, commercially exploit or create derivative works from the author's original contributions is granted without prior written consent.

Third-party dependencies remain subject to their respective licences.

This project is not an official Grubbs Digital or Grubbs Energy product.

See [NOTICE.md](NOTICE.md) for unchanged evaluation-use terms. No new open-source licence is introduced.
