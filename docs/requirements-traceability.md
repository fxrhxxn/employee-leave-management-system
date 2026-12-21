# ELMS requirements traceability — Stage 05A.3

## Stage 05B.3 current reproducibility update - 21 December 2026

The [primary README reproducibility record](../README.md#stage-05b3-reproducibility-record---20-21-december-2026) supersedes historical clean-checkout-pending statements below. Baseline independently verified clean in the expected repository on `feat/leave-management-workflows` at `17c03fc0e6a7864f0f23b42c54db20a0145ed8b4`.

| Requirement / evidence category | Recorded result |
|---|---|
| Docker reproducibility / B-07 | Fresh checkout on the existing Windows computer, separate Compose project/network/volume. Student confirmed uncached builds and PostgreSQL pull; detailed build logs not retained. Terminal-supported Compose validation/startup; PostgreSQL/backend healthy, frontend running without a configured healthcheck. |
| Migrations and repeatable sample data / B-07 | Terminal-supported 21 applied migrations, successful migration/system checks, initially empty database; seed created 6 accounts then left 6 unchanged on each of two reruns; all usernames, roles and manager mappings verified. |
| Automated regression suite | Terminal-supported 98/98 passed in 16.255 seconds; temporary test database created/destroyed. Existing suite rerun, not additional distinct tests; earlier automated results remain historical. |
| Employee-manager-employee workflow / A-01 | Student-reported browser Pass: two submissions, one approval and one rejection, employee visibility of decisions and rejection reason; checklist confirms persisted outcomes after restart and original application after restoration. Not independently observed by Codex. |
| Persistence and restoration / B-07 | Terminal-supported isolated counts 2 requests/2 date records before and after restart; original counts 8/14 preserved after restoration; separate volumes verified; proxied health HTTP 200/status ok. Original containers restarted without rebuilding/recreating; isolated containers/volume retained. |

Verification dates: 20-21 December 2026. README records resolution of shell environment injection, the PowerShell inspection quoting workaround and port 5433 ownership conflict. Frontend exit code 1 during intentional shutdown remains a non-blocking observation with uninvestigated cause despite successful subsequent startup/API communication.

No independent-machine, Linux or CI verification claimed. Existing manual QA gaps and application limitations remain. Stage 05C, Stage 06A, final tracker/effort/AI records, public access, PR self-review/merge verification and Stage 06B submission remain outstanding; production deployment is not verified. Docker CLI unavailable in this documentation session; no application tests or database/container mutations rerun. Only the three intended documents are edited; no staging, commit or push performed. Student review remains pending.

## Retained earlier-stage evidence

Prepared 19 December 2026 against `6cd8a9f`. See [QA report](qa-report.md) for execution evidence and manual test definitions.

## Current mandatory assessment reconciliation - 20 December 2026

This section supersedes historical source/coverage limitations below. Source: developer-supplied requirements following ChatGPT review of the Grubbs brief. Codex did not independently review the PDF. BR rules and X features below remain candidate-defined rules/additions, distinct from mandatory requirements. All 20 manual cases are developer-reported passes; unconfirmed sub-scenarios are listed in the root README. Automated testing and deployment are optional.

| Mandatory assessment requirement | Evidence and current status |
|---|---|
| Discovery, assumptions, priorities and risks | Retained README planning, MoSCoW and assumptions |
| Initial plan and material decision log | Retained README history and initial planning export |
| Complete employee-manager-employee workflow; approval and rejection | QA-C01, F01-F03, G01 developer-reported passes; backend test coverage |
| Separate frontend/backend API; PostgreSQL persistence | Existing architecture and Compose; automated and developer Docker evidence |
| Frontend/backend Dockerfiles; root compose.yaml with three services | Existing setup; developer service recovery evidence; clean-checkout check outstanding |
| Migrations, repeatable sample data and example configuration | Existing migrations, seed tooling and setup instructions; local checks pass; clean-checkout repeatability outstanding |
| Real authentication; at least two employees and one manager | Six synthetic accounts and mappings confirmed; QA-A01 and anonymous 401 evidence |
| Enforced and tested backend access restrictions | Backend auth/role/ownership/team coverage; QA-K01 collective pass; valid-CSRF mutation scenarios not individually confirmed manually |
| Coherent interface and keyboard-accessible controls | QA-L01/M01 collective passes; exact widths and full screen-reader audit not evidenced |
| Ordered tasks, dependencies and completion checks | Retained initial plan and planning export; final evidence review pending |
| Tracker progress throughout development | Historical export retained; GitHub tracker progress/access verification outstanding |
| Incremental meaningful commits | Retained staged history; final evidence review outstanding |
| Meaningful PR, self-review and merge | Verification outstanding; no merge claimed |
| Executed successful/unsuccessful manual QA; direct API checks where necessary | 20 reported passes including rejection/recovery; anonymous auth and health terminal evidence; exhaustive API boundaries unconfirmed |
| Root README executed QA table; evidence, defects, fixes, retests and limitations | All 20 rows now included; no defects reported or new fix/retest claimed; limitations explicit |
| Reproducible Docker setup and clean-checkout check | Developer terminal evidence (20 December 2026): LeaveRequest 8 / LeaveRequestDate 14 before restart, after restart and after full recreation; post-recreation health returned HTTP 200 with `{"status":"ok"}` twice. Post-recreation count/health evidence gap resolved; Stage 05B clean-checkout check remains outstanding |
| Public repository and accessible tracker evidence | Visibility/access verification outstanding |
| Approximate effort and AI usage disclosure | Final records outstanding |
| One root README containing required assessment documentation | QA record included now; Stage 06A consolidation outstanding; separate documents remain working support |

Stage 05C final technical/security review and Stage 06B submission also remain outstanding. Screenshots deferred. Ready for Stage 05B after developer approval, not final submission. See [root README](../README.md) for complete evidence and limitations.

## Historical source and classification (Stage 05A.1)

The original external assessment brief is not present in the repository. The README's **Assessment target** records a complete cross-role workflow supporting approval and rejection. This is secondary evidence, not verification of the complete external brief. Detailed BR-01–BR-30 rules are explicitly candidate-defined assumptions. The initial MoSCoW plan and decision history establish the project baseline; later Stage 04B/04C sections and API documentation establish implemented additions. Do not represent all project choices as original assessment requirements.

Sources reviewed: [README](../README.md) (assessment target, MoSCoW, BR rules, decisions and staged evidence), [API contracts](stage-04a-api.md), [initial planning export](evidence/planning/2026-12-16-initial-board.csv), implementation and backend test suites. The planning export is historical, not current remote issue status. No remote issues were changed.

Status key: **Automated pass / developer-reported manual pass** means relevant backend tests passed in the current full suite, not that browser acceptance passed. Frontend lint, type checking and build are static/build evidence only. Paths below are repository-relative; backend test modules are under `backend/`.

| ID / provenance | Requirement or approved feature | Implementation components | Existing automated coverage | Manual verification | Current status |
|---|---|---|---|---|---|
| A-01 / recorded assessment minimum | Employee submits; manager approves and rejects; employee sees persisted result | `leave_requests/services.py`, views, models; `leave-workspace.tsx` | `test_workflows.SubmissionTests`, `ReviewTests`, `ApiTests`; `test_responses.SnapshotTests` | QA-C01, F01–F03, G01 | Automated pass / developer-reported manual pass; reconciled using supplied requirements |
| B-01 / baseline BR-01–05 | Session authentication, roles, employee ownership, current-team isolation | `accounts` models, authentication views, permissions; scoped leave queries; `auth-screen.tsx` | `accounts.tests.UserTests`, `accounts.test_auth.AuthenticationTests`; workflow `ApiTests`, response `RoleRegressionTests` | QA-A01, K01 | Automated pass / developer-reported manual pass |
| B-02 / baseline BR-06–10 | One category, consecutive dates, max 90 dates, FULL/AM/PM and exact day totals | Leave serializers, services and models; calendar draft grouping | `test_workflows.SubmissionTests`, `leave_requests.tests.LeaveTests`, `test_calendar.BatchTests` | QA-C01, D01 | Automated pass / developer-reported manual pass |
| B-03 / baseline BR-11–17 | Mauritius today, weekends included, category-specific past limits, required/500-character explanations | Leave validation/services; calendar assignment modal | `SubmissionTests.test_categories_today_and_retrospective_boundaries`, `test_mixed_past_and_future`, `test_local_date_is_used`, `test_explanation_boundaries_and_choices` | QA-D01 | Automated pass / developer-reported manual pass |
| B-04 / baseline BR-18, 28 | Slot overlap prevention; opposite halves compatible; rejected/cancelled slots reusable | Submission service, employee-first locks, cancellation-aware queries | `SubmissionTests.test_all_overlap_combinations`, `test_rejected_and_cancelled_do_not_block`; workflow `ConcurrencyTests`; calendar `BatchConcurrencyTests` | QA-D02, H01, O01 | Automated pass / developer-reported manual pass |
| B-05 / baseline BR-19–25 | Pending creation; complete per-date review; required rejection reasons; atomic save; immutable outcomes and derived partial status | Review service, models, serializers; request details | `ReviewTests`; workflow `ConcurrencyTests`; response snapshot/interleaving tests | QA-F01–F03, G01, O01 | Automated pass / developer-reported manual pass |
| B-06 / baseline BR-29–30 | Retain history; no UI deletion or entitlement/payroll enforcement | Protected models; routes; approved-day labels | `LeaveTests.test_protection`, `test_reviewer_reference_protected`; enhancement history test | QA-G01, H01, J01 | Relevant automated pass / developer-reported manual pass; exclusions are scope boundaries |
| B-07 / baseline infrastructure | PostgreSQL persistence, reproducible Docker setup and synthetic role mappings | `compose.yaml`, Dockerfiles, migrations, seed command | `UserTests` seed/mapping tests; Django system/migration checks | QA-N01; clean-checkout setup | Local checks pass; Docker evidence developer-reported; restart evidenced; clean-checkout pending |
| B-08 / baseline responsive usability | Responsive role workspaces, loading/error/empty states, keyboard access | Shared workspace, `globals.css`, auth and leave components | Frontend lint, TypeScript and production build only; no browser suite claimed | QA-A01, L01, M01, O02 | Build checks pass / developer-reported manual pass |
| X-01 / Stage 04A/B implementation addition | Paginated history/team queue, server-side filters, relative links, consistent response snapshots | `queries.py`, pagination, API views; `manager-request-table.tsx`, workspace | `test_responses.PaginationTests`, `SnapshotTests`, `InterleavingTests`; calendar `SecurityTests` | QA-E01, G01 | Automated pass / developer-reported manual pass |
| X-02 / approved Stage 04B calendar extension | Employee month/week draft assignment, edit/unassign independent halves, final review and atomic grouped batch | `calendar.py`; `leave-calendar.tsx` | `test_calendar.BatchTests`, `SecurityTests`, `BatchConcurrencyTests`; UI interactions not automated | QA-B01–B02, C01, D02, M01 | API automated pass / UI developer-reported manual pass |
| X-03 / approved Stage 04B manager calendar/table | Semantic request table, view switching, current-team calendar, preserved filters/state | Calendar APIs; `manager-request-table.tsx`, `leave-calendar.tsx`, workspace/CSS | Calendar scope, window, filters and clipped mixed-request tests | QA-E01, L01 | API automated pass / UI developer-reported manual pass |
| X-04 / approved Stage 04C, BR-26–28 | Own entirely pending cancellation, optional reason, retained history, released dates, conflict recovery/focus | `enhancements.py`; `leave-enhancements.tsx`, workspace | `test_enhancements.EnhancementTests`, `CancellationConcurrencyTests`, `RemediationTests` (ownership and valid-CSRF wrong role) | QA-H01, K01, M01, O01 | Backend automated pass / browser pass reported; failed refresh retry unconfirmed |
| X-05 / approved Stage 04C | Advisory other-team-member approved slots, including mixed requests; exclude requester/cancelled/pending/rejected; no explanations | Availability endpoint and UI | `EnhancementTests.test_availability_scope_and_half_days`, `RemediationTests.test_availability_exclusions_and_all_durations` | QA-I01, K01 | Automated pass / developer-reported manual pass |
| X-06 / approved Stage 04C | Scoped all-time dashboard counts and approved days, half-days, partial/cancelled/empty handling | Dashboard endpoint, validated dashboard rendering | `EnhancementTests.test_dashboard_partial_and_cancellation`; `RemediationTests.test_populated_dashboard_isolation`, `test_empty_employee_dashboard` | QA-J01, O02 | Backend automated pass / browser malformed-response and display checks pending |
| X-07 / approved Stage 04C | Approve all/Reject all update editable drafts only; explicit atomic final submission | `leave-workspace.tsx`; existing review endpoint | Backend `ReviewTests` cover final payload rules/atomicity; no automated browser shortcut coverage | QA-F03, M01 | Final-service automated pass / shortcut interaction pass reported |

## Coverage assessment and limits

The recorded assessment minimum and implemented project rules have component and test mappings. All 98 discovered backend tests passed; the targeted enhancement module passed 15 tests (overlapping the full suite, not 15 additional tests). Automated coverage is strongest for backend authorization, validation, persistence rules and concurrency. It does not establish browser integration, proxy behavior, accessibility, responsive layout or Docker restart persistence. Those remain release gates in the QA report.

The current API sections supersede historical statements that calendars/cancellation/statistics were unimplemented. Historical evidence is retained rather than silently rewritten. Dashboard snapshots materialize scoped histories in Python; large-history scalability remains a documented limitation. Pagination count/page membership can change between statements; no cross-page snapshot is promised. The manager team-member count is a separate query. None of these limitations should be tested as a guarantee of a transaction-wide dashboard or pagination snapshot.

PWA, notifications, public registration, password reset, balances and payroll are not acceptance requirements for this frozen scope. Confirm any broader assessment obligations against the original external brief before submission.
