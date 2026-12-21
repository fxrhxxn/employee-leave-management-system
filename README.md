# Employee Leave Management System (ELMS)

## Stage 05C.3A final technical corrections - 21 December 2026

The developer accepted the Stage 05C.3 independent review: zero Critical, High or Medium findings and two Low findings. This focused remediation restores four request-detail separators to the exact U+00B7 middle dots from `a848e0e` and reconciles the current runtime-verification status. Both Low findings are corrected and the targeted validation below passed. No feature, logic, API, backend, test, migration, dependency or Docker configuration changes are included.

Evidence remains distinct: Stage 05B documents the historical pre-refactoring clean checkout; Stage 05C.1 records post-refactoring automated validation; Stage 05C.2 records developer-reported rebuilt Docker/backend verification, record preservation and all 23 targeted browser checks; Stage 05C.3 records the independent technical review. That independent review passed all 98 backend tests in 32.433 seconds outside the sandbox after timezone-file access restrictions affected the initial run; the isolated test database was destroyed. It also passed frontend lint, TypeScript and production build checks. Browser and Docker results were not independently replayed.

Stage 05C.3A executed validation: `npm.cmd run lint`, `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` and `npm.cmd run build` from `frontend/` passed; the build generated 12/12 static pages. Strict UTF-8 inspection of 88 hand-authored frontend/backend source files found no U+FFFD replacement characters after correction. All four corrected display lines matched the Phase 1 formatting commit exactly after indentation normalization. `git diff --check` passed (README line-ending warning only), and `git status --short` retained the existing Phase 2 inventory. The backend suite is not repeated for this display-text/documentation-only correction. Developer-side frontend image rebuild and visual inspection of the four corrected locations remain outstanding.

Retained limitations: CSS modularization is deferred; Docker uses development servers; production hardening remains outside the verified local configuration; secret scanning was limited, not exhaustive; the intentional frontend shutdown exit-code observation remains unexplained. Final external-access, tracker, PR/self-review/merge and submission checks remain outstanding. Repeat focused clean-checkout build/start/import verification after the reviewed refactor is committed. Full README consolidation, final effort and AI records remain Stage 06A work. No staging, commit, push or merge is performed in this stage.

## Stage 05C.1 Phase 2 structural refactoring - 21 December 2026

Starting baseline: clean `refactor/code-quality-and-architecture` at `a848e0e123a13755fee6bc72a79bbce8e714ce6a`; parent `feat/leave-management-workflows` remains at `5b92cd41c2047ba23db3e2bc1f5e992f0fcc8c45`. This frontend reorganization has completed developer-reported Stage 05C.2 runtime verification and the accepted Stage 05C.3 independent review. The two Low findings are addressed in Stage 05C.3A below; finalization remains pending.

Application implementations now live under `frontend/src/features`: auth, workspace/navigation, dashboard, employee cancellation/legacy creation, shared leave calendar/list/detail/summary/API contracts, and manager table/filters/availability. Existing component paths and `lib/leave.ts` retain compatibility exports, including `LegacyCreate`. Routes and client boundaries are preserved. Listing/detail hooks retain the original state, effects, cleanup and handlers; calendar helpers, types and API handling are colocated without changing draft state ownership. Manager review remains integrated with shared request detail to preserve its state lifetime. Calendar views remain mounted while hidden.

Global CSS is unchanged: shared selectors, dynamic status classes and responsive cascade need browser comparison before CSS Module migration. Django modules, models, transactions, queries and tests are unchanged; no backend extraction was justified in this pass. `.editorconfig` and root `AGENTS.md` document formatting, feature colocation, dependency boundaries and regression requirements; frontend-specific instructions remain intact.

Executed against the refactored checkout: Django system check passed; `makemigrations --check --dry-run` reported no changes; `migrate --check` passed; all 98 backend tests passed in 38.950 seconds, with the isolated test database destroyed. Frontend ESLint, TypeScript and Next.js production build passed (12/12 static pages). Statement comparisons matched six extracted component bodies and two hook logic bodies to the formatting baseline. These checks do not establish visual equivalence.

At the time of Stage 05C.1, browser discovery and Docker CLI access were unavailable to Codex, so runtime verification was deferred. Stage 05C.2 subsequently completed developer-reported rebuilt Docker runtime and backend verification, preservation of existing application records, all 23 targeted browser regression checklist items, and Employee and Manager interface verification, with no visual or functional regressions reported during those checks. These are developer-reported results, not independently observed browser or Docker results. No additional logs, timings, screenshots, request identifiers or record counts are claimed.

Retained developer-side runtime verification procedure (Stage 05C.2 completion is reported above): first confirm this checkout's Compose project and port ownership; leave the retained clean-checkout project stopped. From the repository root, use the existing `.env` and volumes:

```powershell
docker compose config --quiet
docker compose build backend frontend
docker compose up -d --wait
docker compose ps
curl.exe -i http://localhost:3000/api/health/
docker compose exec backend python manage.py check
docker compose exec backend python manage.py makemigrations --check --dry-run
docker compose exec backend python manage.py migrate --check
docker compose exec backend python manage.py test accounts leave_requests --noinput
```

Record request/date counts and representative saved outcomes before rebuilding and compare them afterwards; use read-only inspection, not reseeding or resets. Verify both roles, session restoration/logout, calendar drafts/edit/unassign, submission, history/filter/pagination, approval/rejection/partial review, cancellation/conflict recovery, dashboard and availability. Use a separately authorized isolated QA database for record-changing browser scenarios. Compare desktop/mobile layout, dialogs, keyboard focus and retained table/calendar state. Do not delete either PostgreSQL volume. Repeat focused clean-checkout build/start/import verification after the reviewed refactor is committed; historical Stage 05B evidence applies to the earlier baseline only.

> **Status:** Stages 00-04C implemented at `6cd8a9f`; functional development frozen. Stage 05A.3 records 20 developer-reported manual QA passes with no defects reported. Stage 05B reproducibility evidence is recorded below; remaining release gates are outstanding. Earlier sections retain historical evidence.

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

### Limitations and remaining work

Stage 05B reproducibility evidence is recorded, pending student documentation review. Detailed build logs were not retained; manual browser results are student-reported. Existing QA/application limitations remain. Public repository access, final submission, final PR merge and production deployment have not been verified. Stage 05C technical/security review, Stage 06A README consolidation, final effort/AI records, tracker evidence, PR self-review/merge and access verification, and Stage 06B submission remain outstanding.

Docker CLI was unavailable in Codex's execution environment. No application tests, builds, container mutations or database operations were rerun for this documentation-only stage. The root README remains the primary assessment document; full restructuring is deferred to Stage 06A.

## Retained Stage 05A.3 consolidated QA sign-off - 20 December 2026

Functional development remains frozen at `6cd8a9f` on `feat/leave-management-workflows`. Stage 05A.3 baseline: README.md modified and the two supporting QA documents untracked; no unexpected functional changes. Locally recorded upstream is in sync (no fetch; live remote status unverified).

The developer completed Stage 05A.2 and collectively confirmed all QA rounds passed with no defects reported: **20 distinct cases, not 21**. Codex and ChatGPT did not independently observe the browser interactions. Each Pass below means developer-reported overall case success, not individual confirmation of every planned sub-step. Preconditions, steps and data are retained test definitions, not newly supplied fixture logs. Notes requesting artifacts are planned evidence instructions, not claims of captured evidence.

**Not Tested / not separately evidenced sub-scenarios:** multi-page pagination, every API boundary, malformed-response simulation, valid-CSRF unauthorized mutations, failed conflict-refresh retry, a full screen-reader audit, exact viewport measurements and conditional empty-account fixtures. Existing backend coverage remains applicable but is not manual evidence. No request IDs, screenshots, browser versions, timing measurements, individual observations or fixture records are invented. Screenshots are deferred.

### Automated verification

Retained Codex-executed Stage 05A.1 local results: full backend suite **98/98 passed**; targeted enhancement suite **15/15 passed**, overlapping the full suite (not additive); Django system checks zero issues; no migration drift; migration application check passed; frontend ESLint, TypeScript, Next.js production build and Git whitespace checks passed. Earlier Docker builds/tests were developer-executed, distinct from Codex local verification. Application tests were not rerun for this documentation-only stage.

### Authentication evidence

Developer terminal evidence confirmed six synthetic accounts: manager01 manages employee01/employee02; manager02 manages employee03/employee04. Unauthenticated `GET /api/auth/me/` returned HTTP 401 Unauthorized, `WWW-Authenticate: Session`, and Cache-Control containing `no-cache`, `no-store` and `private`. Manual authentication/session scenarios were developer-reported passes. No cookie or CSRF token values are recorded.

### Docker persistence evidence - developer executed

Before restart: LeaveRequest count **8**, LeaveRequestDate count **14**. `docker compose restart` completed successfully. `docker compose up -d --wait` recovered all services; `docker compose ps` showed backend and PostgreSQL healthy, frontend running. `GET http://localhost:3000/api/health/` returned HTTP 200 OK with `{"status":"ok"}`. After restart the counts remained **8** and **14**.

`docker compose down` removed all three containers and the Compose network; no volume deletion was requested. `docker compose up -d --wait` recreated the network and all three containers; backend/PostgreSQL were healthy and frontend running. Additional developer-executed terminal evidence supplied on 20 December 2026 confirms post-recreation LeaveRequest count **8** and LeaveRequestDate count **14**, identical before restart, after restart and after full container recreation. Post-recreation `GET http://localhost:3000/api/health/` succeeded twice, each returning HTTP 200 OK with `{"status":"ok"}`. The missing post-recreation count and health evidence gap is resolved. This is developer-executed evidence, not independently observed by Codex; count equality does not prove every persisted field. No destructive reset was executed.

### Limitations, defects and release gates

No defects were reported; no new fix/retest cycle is claimed. Known limitations remain memory-only drafts, no idempotency guarantee/automatic batch retry, dashboard history materialization in Python at scale, separate count snapshots and pagination membership changes under concurrent writes.

Outstanding: Stage 05B clean-checkout reproducibility; Stage 05C final technical/security review; Stage 06A final README consolidation; final effort and AI usage records; GitHub tracker progress/evidence verification; meaningful PR self-review and merge verification; public repository visibility/access verification; Stage 06B final submission.

Assessment reconciliation uses the developer-supplied requirements following ChatGPT review of the original brief. Codex has not independently reviewed the PDF; no recruitment document is added. The root README must hold assessment documentation; separate QA/traceability files remain working support. Automated testing and deployment are optional. Planning and decision history remain retained.

**Verdict:** consolidated developer-reported QA recorded; ready for Stage 05B after developer approval, not final submission sign-off.

### Executed QA table

The evidence qualifications above apply to every row. Steps/test data describe intended case scope; actual results are collective reports.

| Scenario | Preconditions | Test data | Steps | Expected result | Actual result / attribution | Pass, Fail or Not Tested | Scope / planned evidence notes |
|---|---|---|---|---|---|---|---|
| QA-A01 Authentication/session | QA deployment running; E1/M1 credentials available | E1, M1; one deliberately invalid password attempt | Open protected URL anonymously; attempt invalid login; sign in E1; refresh and open another tab; visit manager route; logout and revisit protected URL; sign in again | Anonymous gated; generic invalid-login error; session restores correct identity; wrong-role route denied; logout invalidates session; no credential persistence in client storage | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Capture route/session behavior without secrets; backend CSRF tests already pass |
| QA-B01 Calendar selection/assignment | E1 signed in; free future dates selected | A/R/P; LOCAL, SICK, OTHER, ABSENCE; FULL/AM/PM | Navigate month/year and week; select single date, forward/backward ranges, double-click; use mobile date fields; assign category/duration/reason; cancel a new modal; inspect network and totals | Monday/calendar boundaries correct; selected dates exact; category required; reason rules clear; assignment is local only; Cancel leaves draft unchanged; no submission POST until final confirmation | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Include month/year/leap boundary navigation; record actual chosen dates |
| QA-B02 Draft editing/unassign | E1 draft includes independent AM and PM on same date plus another date | Opposite halves with different categories/reasons | Edit AM, inspect prepopulation/title; Save changes; reopen and Unassign; inspect PM/totals; cancel edits; navigate period and trigger same-user session recheck; cancel then confirm Clear entire draft on expendable draft | Edit assigned leave shows Unassign left, Cancel/Save right; only chosen draft removed; PM/unaffected assignments retained; totals/category breakdown update; same-user recheck retains drafts; clear-all confirms; saved records never show local Unassign | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Recreate needed A/R/P draft afterwards; reload persistence is not promised |
| QA-C01 Batch submit | E1 draft rebuilt; free dates checked | A, R, P; adjacent matching entries and nonadjacent/different-category or reason groups | Inspect final grouped review; dismiss once; confirm once; attempt rapid repeat click; record IDs; reload history/details | One confirmed atomic batch; matching consecutive entries group deterministically; gaps/category/reason differences remain separate; no group exceeds 90 dates; all saved Pending with exact FULL/half-day totals; duplicate click blocked | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Record request IDs A/R/P and persisted response; no automatic retry on uncertain network outcome |
| QA-D01 Validation boundaries | Separate QA fixtures/free dates; no existing overlap at boundary dates | T, T−30, T−31; 90/91 consecutive dates; 500/501 chars; blank/whitespace reasons | Try LOCAL/OTHER past dates; SICK/ABSENCE T−30 then T−31 and valid mixed past/future; today and weekend; required reasons blank/whitespace; text lengths; 90 then 91 dates; use authenticated API if UI prevents invalid input | Category/date/length rules enforced by server; today/weekends valid; inclusive 30-day/90-date/500-char limits; invalid batch saves nothing and explains fields | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Large valid fixtures only in isolated QA environment; avoid consuming shared fixture dates |
| QA-D02 Overlap and batch atomicity | A pending FULL; separate AM-only pending slot; authorized API available | Same date FULL/AM/PM; opposite PM; batch with valid plus overlapping assignment | Attempt all intersecting slots against FULL; try AM duplicate and opposite PM; submit mixed valid/conflicting batch; inspect history/calendar | Pending/approved intersecting slots rejected; opposite halves compatible; failed batch creates no requests; no lost draft data; rejected/cancelled slots reusable (also H01) | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Record before/after request IDs/count; never assume failed HTTP response proves rollback |
| QA-E01 Manager table/calendar | M1 signed in; A/R/P pending; sufficient scoped data for pagination | Employee/category/status filters; >20 matching requests only if available or prepared in isolated QA | Inspect semantic table; apply each/combined filters and Reset; follow next/previous; switch Calendar/Table; change calendar period; reopen saved entry | One row/request; all columns including Action; pending Review vs processed View; server-side filters and relative links retain filters; counts/range accurate for stable data; calendar state preserved; saved links correct; Status label clear | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Capture network query and desktop/mobile views; pagination remains Not Run if no second page; don't mass-create in shared DB |
| QA-F01 Full approval | M1 can view A pending | A FULL; optional harmless approval comment | Open Review; approve every date; inspect draft; explicitly submit once; reload | Draft makes no persisted change before submit; atomic save; Approved status, full requested/approved totals; reviewer/time/comment retained; final decision read-only | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Link A ID and before/after evidence; assessment critical path |
| QA-F02 Full rejection | M1 can view R pending | R AM; required rejection reason | Reject without reason and try submit; add reason; explicitly submit; reload | Missing reason blocks save; valid rejection persists atomically; Rejected status, approved 0, explanation retained; date becomes available for resubmission | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Assessment critical rejection path |
| QA-F03 Partial review/shortcuts | M1 can view three-date P pending | P FULL/AM/PM; distinct per-date comments | Click Approve all then Reject all; inspect network; individually change FULL and AM back to approve; omit PM reason and try save; add reason; cancel final confirmation once, then submit | Shortcuts change draft only; individual edits remain possible; no POST until final confirmation; mandatory rejection reason; all decisions save together; Partially approved with 1.5 approved days out of 2.0 requested | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Check repeated/final review is unavailable; explicit expected totals assume recorded P durations |
| QA-G01 Employee persisted outcomes | A/R/P reviewed; E1 signs back in | Recorded A/R/P IDs, comments and totals | Reload dashboard/history; open each detail from history and calendar; refresh and open second session/tab | Approved/Rejected/Partially approved status and individual outcomes match persisted manager decisions; exact totals/comments visible; no final-state editing/cancellation; calendar representations remain correct across clipped period | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Capture employee evidence for all three outcomes, not just manager success toast |
| QA-H01 Cancellation/resubmission | E1 owns fresh entirely pending C | C PM; blank then valid optional reason; 500/501 chars | Open cancel dialog, dismiss; verify unchanged; inspect length validation; cancel with valid optional reason; reload detail/calendar; submit new request on same slot | Dismissal does nothing; max 500 enforced; cancellation retained with timestamp/reason and dates; status/actions update; no delete; same slot successfully resubmits; focus lands on surviving heading/notification | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Record old/new C IDs; do not confuse local draft Unassign with persisted cancellation |
| QA-I01 Advisory availability | E2 has approved FULL/AM/PM on V; a mixed request with approved date; E1 target overlaps V; E3 approved outside team | Also E2 pending/rejected/cancelled fixtures; E1's own records | M1 opens E1 target availability; compare rows against E2 persisted outcomes; inspect response; check empty target dates | Only other current-team employees' approved dates appear, including approved portion of partial request; FULL/Morning/Afternoon correct; no requester, outsider, pending/rejected/cancelled or employee explanations; advisory does not block decision | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Reuse review workflows to prepare fixtures; do not manipulate stored states directly |
| QA-J01 Dashboards | Record initial all-time counts/totals for both teams and E1; empty account available separately | A/R/P/C deltas; E3 approved request; verified empty employee | Compare dashboard to authorized history/API after each transition; sign into M2/E3; inspect empty employee dashboard | Correct status counts and exact half-day approved totals; partial contributes approved dates only; cancelled contributes zero; no cross-owner/team leakage; zero state readable; all-time and approved-days labels not entitlement; manager UI omission of cancelled tile matches documented contract | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Compare deltas to existing baseline, not absolute fixture counts; empty case blocked if unavailable |
| QA-K01 Role/ownership/team isolation | Authorized IDs recorded for E1 and E3 requests; both managers available | Existing IDs, valid CSRF per active session | E2 tries E1 detail/cancel; M2 tries E1 list/detail/review/availability; M1 filters by E3; manager tries employee cancellation with valid CSRF; employee tries manager endpoints; anonymous requests | Inaccessible detail/mutation IDs hidden with 404; wrong-role 403 independent of CSRF; invalid/out-of-team filter 400; anonymous denied; no records changed or private explanations disclosed | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Capture sanitized status/body; do not use missing-CSRF failure as proof of role enforcement |
| QA-L01 Responsive layout | Populated employee/manager screens; browser responsive tooling | Widths 320, 390, 768, 1024, 1440, 1920px; record height/zoom/browser | At each width inspect dashboard, calendar month/week, table, filters/pagination, details and modal; scroll table; open sidebar/menu | Workspace fills sidebar remainder; no page-level horizontal overflow; wide screens show all table columns including Action without unnecessary scroll; smaller screens scroll table internally with headers retained; controls align, grids wrap, forms/dialogs remain bounded | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Capture all six widths; table must never become request cards; accepted design is baseline |
| QA-M01 Keyboard/modal accessibility | E1 draft and pending cancel target; M1 pending review | Keyboard only; screen reader where available | Tab through navigation/filters/table actions; open assignment/final-review/cancel dialogs; test Escape, Tab/Shift+Tab, dismissal; trigger validation; cancel successfully; use shortcuts and final review confirmation | Named controls, visible focus, logical order; modal focus contained/restored; errors announced; no lost focus after cancel trigger disappears; surviving heading/notification receives focus; all primary actions operable | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Record actual browser/screen reader; no accessibility pass based solely on lint |
| QA-N01 Persistence after Docker restart | Authorized QA restart window; prior A/R/P/C IDs and dashboard baseline saved | Existing synthetic records and unchanged credentials | Record statuses/comments/timestamps/counts; run `docker compose restart`; wait for `docker compose ps` healthy/running; sign in or restore session; reopen same IDs and dashboards | All three services recover; records/outcomes/cancellation metadata and totals persist through named volume; credentials unchanged; auth remains usable | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Do not use `down -v`, delete volumes, reseed or reset; record pre/post evidence and service output |
| QA-O01 Cancellation/review race | Separate E1/M1 profiles viewing same fresh pending X; repeat with another free X | X requests; network interception/offline toggle for refresh failure | Submit manager review then employee's stale cancel; inspect 409 and subsequent GET; repeat with cancel first then stale manager review; for cancellation conflict block refresh GET, then restore network and Retry refresh; attempt duplicate clicks while updating | Only one final transition persists; employee 409 retrieves current details/status and removes ineligible cancel action; clear conflict message; failed refresh offers GET retry without re-POST; duplicates disabled; manager cannot overwrite cancelled record | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Manual ordering tests stale-state recovery; deterministic simultaneous contention is covered by backend tests, not claimed from click timing |
| QA-O02 Error/empty/loading/session recovery | Browser network tools; spare draft; no destructive fixtures | Offline/delayed GET, expired session, rejected CSRF, malformed dashboard mock | Delay/block list/detail/dashboard/availability GETs; retry; expire test session; attempt guarded mutation; in local browser mock unexpected dashboard keys/non-numeric counts; restore normal networking | Loading/error/empty states understandable; recovery works; no duplicate mutation or automatic uncertain POST retry; sign-in restored safely; CSRF failure does not save; malformed counts never create unlabelled tiles or React crash | Developer-reported pass, 20 December 2026; collective round confirmation | Pass | Browser response override only, no backend changes; inspect persisted data before retrying an ambiguous POST; omit secrets from evidence |

## Stage 04B implementation review (19 December 2026)

Developer-supplied final Stage 04A evidence (not executed by Codex): backend image built and recreated healthy; PostgreSQL healthy; frontend running; Django checks zero issues; no migration drift; migration application check passed; 74/74 tests in 12.997 seconds; targeted response/concurrency 12/12 in 2.122 seconds; proxied health 200, anonymous Employee and Manager 401; whitespace check passed; 4bb39cf pushed and working tree clean. Authenticated multi-page proxy verification remains outstanding.

Stage 04B adds employee submission, paginated history/details and manager pending/processed/all lists with individual-date atomic review. T13/T15 implementation is available for review, but acceptance QA is incomplete. Shared client components live in frontend/src/components/leave-workspace.tsx; types, bounded UTC date generation, Mauritius today, pagination checks and API calls live in frontend/src/lib/leave.ts. Existing AuthScreen restores sessions and gates every route. Routes: /employee/, /employee/requests/, /employee/requests/new/, /employee/requests/[id]/, /manager/, /manager/requests/, /manager/requests/[id]/. Root routes show lists.

Green/white tokens use the approved palette, with https://grubbsenergy.com/en as visual inspiration only. System sans-serif avoids external font downloads. Responsive cards and wrapping navigation replace wide tables; labelled controls, focus outlines, text status labels, disabled mutations and native review confirmation support keyboard use. Hooks hold local form state; effect cleanup ignores stale list/detail responses; TypeScript models mirror API enums and decimal-string totals. POSTs obtain fresh CSRF tokens and use same-origin cookies with no-store fetching. Backend remains authoritative for authorization, overlap and atomic decisions. No backend/schema/dependency modifications.

Known gaps before Stage 04B acceptance: browser workflows and screenshots not executed; runtime response validation is basic; active navigation styling and selected decision highlighting need refinement; submission success announcement and logout-error display need refinement; session revalidation currently unmounts forms and can discard unsaved input. API transport duplicates some existing auth transport logic. Docker CLI unavailable. No normal application records or passwords changed.

Stage 04C manual checklist (use an isolated database): sign in as each role; submit valid full/half-day ranges; check 90/91-day and 30/31-day boundaries, required/500-character reasons, overlap conflicts; review full approval, rejection and mixed outcomes with per-date comments; retrieve persisted Employee outcomes; test repeated review 409 and unavailable IDs; follow actual proxy pagination in both directions preserving each Manager filter; test session expiry, restoration, logout and wrong-role routes; inspect widths 320/390/768/1024/1440, keyboard focus, screen-reader announcements and contrast; capture login, submission, history, details, queue, review and mobile screenshots. Complete clean-checkout QA (T23). T22 documentation updated; remote issues unchanged. No staging, commits or pushes authorized or performed.

Actual final Codex checks: `npm.cmd run lint` passed without warnings; `npx.cmd tsc --noEmit` passed; `npm.cmd run build` passed and generated all listed routes without font downloads; `git diff --check` passed. Initial checks exposed an effect-cleanup edit error and source encoding issue, both corrected before these final passes. Browser integration was not executed. Final Git state: README, globals.css and auth-screen.tsx modified; Employee/Manager request routes, leave-workspace.tsx and leave.ts untracked. Recommended eventual commit: `feat: implement responsive employee and manager leave workflows` (after remaining acceptance gaps are resolved).

### Stage 04B refinement progress
Runtime checks now validate required leave and nested date fields, enums, decimal strings, timestamps and paginated results before rendering. Auth responses validate user identity/role and CSRF token shape. Same-user session rechecks retain the mounted workspace; identity/role keys reset state on changes, and unauthorized session restoration clears the user. Logout errors are visible. Submission confirmation survives navigation, saved details explicitly indicate read-only state, and selected review decisions use semantic green/red styling with text labels.

Executed refinement checks: frontend lint, TypeScript and production build passed; Git whitespace check passed. Six dependency-free Node assertions passed for malformed detail rejection, empty page acceptance, external/protocol-relative/wrong-endpoint pagination rejection and bounded range generation. Browser integration, screenshots, viewport checks and session/form interaction regression tests were not executed. These changes are not a full Stage 04B acceptance sign-off: active navigation/filter synchronization, comprehensive duplicate-submission/stale-response interaction tests and browser verification still need completion. The Stage 04C manual checklist above remains applicable. No backend changes, dependencies, records, passwords, commits or remote issue updates.

### Stage 04B.2 calendar implementation progress
Employee new-request now opens a shared month/week calendar; Manager has a Table/Calendar switch. Local assignments support separate categories, reasons and durations, modal bulk defaults and individual overrides, half-day draft conflict checks, removal/clear, complete draft summary and confirmed atomic submission. Calendar period navigation retains drafts; reload warns and drafts remain memory-only. Same-user authentication checks retain the component; logout/identity changes clear it. Month grids start Monday, show 42 days, and week grids show AM/PM. Existing saved entries link to existing details/review screens. No external assets/fonts/dependencies or schema changes.

New API contracts and deterministic grouping are documented in docs/stage-04a-api.md. Existing submission service and employee lock are reused inside one outer transaction. Calendar queries use existing response snapshots; they do not calculate overall status from clipped dates.

This is a partial implementation, not Stage 04B.2 acceptance completion. Outstanding: editing/group removal of draft assignments; category breakdown; richer final-review dialog; manager employee selector and matching server filters in Table view; preserving calendar state across Table/Calendar switches; robust runtime validation of new calendar/batch responses; complete mouse/double-click/mobile interaction QA; modal/keyboard accessibility and responsive screenshots; exhaustive new authorization, consistency and concurrency tests. Existing history/review screens remain available. Normal application records/passwords were not changed.

Manual QA: use an isolated database; verify month/year/leap boundaries and Monday weeks, forward/backward selection and keyboard/mobile date fields, modal cancellation with no POST, opposite half-day categories, draft conflict handling, navigation/recheck preservation, batch grouping and all-or-nothing failure, Manager scope/status filters, cross-period mixed decisions, saved-entry links, logout clearing, widths 320/390/768/1024/1440 and screen-reader/focus behavior. Run Compose system/migration checks and full suite, then capture Employee month/week/modal/draft/review and Manager table/month/week/mobile screenshots. No browser or Docker pass is claimed.

Actual Stage 04B.2 verification: Django system check passed, migration drift absent, migration application check passed. Full backend suite passed **80/80 in 35.288 seconds**, preserving the existing 74 tests and adding six calendar/batch tests. Initial sandbox run failed on timezone-file access; successful rerun used the same interpreter outside the sandbox and isolated PostgreSQL test database (destroyed after completion). Frontend lint, TypeScript and production build passed after final selection fix. Git diff whitespace check passed. No new batch-vs-individual concurrency test or browser/screenshot execution is claimed. T13/T15 calendar extension remains partially implemented; T22 documentation updated, T23 final clean-checkout QA remains outstanding.

### Stage 04B.3 refinement
Draft calendar buttons now open prepopulated editing. Confirm replaces only the edited assignment; cancel preserves it. Selected-range removal and category totals are available. A native modal presents grouped requests, reasons, dates, durations and category/overall totals before confirmation. The preview uses Unicode code-point ordering to match Python grouping instead of locale-dependent ordering. No draft edit writes to the API.

Both manager views provide team employee and category filters. GET /api/manager/employees/ returns only the current manager's employees. Existing Manager list now validates employee/category filters and applies them before pagination; calendar uses the same filters. Invalid/out-of-team employee values return generic 400. View components remain mounted while hidden, preserving separate filter defaults, table pagination and calendar period/view. No browser storage is used.

New response checks validate calendar entry enums and required presentation fields, batch request detail responses and team options. Batch success clears drafts only after validated response. Native dialogs provide modal keyboard/focus behavior, subject to browser QA. New regression tests exercise CSRF/roles/strict fields, scoped options/filtering, clipped mixed/cancelled statuses and real PostgreSQL contention for batch/batch and batch/individual submissions. Existing locking/transaction architecture and schema are unchanged.

Remaining verification: browser-driven interaction, screenshots, screen-reader/modal focus and viewport checks have not been executed. New response validation still warrants deeper adversarial coverage; toolbar/loading/error behavior and crowded mobile cells need visual acceptance review. Use the prior manual checklist plus draft edit/cancel/conflict, selected-range removal, grouped review totals, manager combined filters across pagination and preserved state on view switches. No acceptance claim is made for unexecuted browser tests. T13/T15 implementation advanced; T22 documentation updated; T23 clean-checkout QA remains outstanding.

Final Stage 04B.3 executed validation: full accounts/leave_requests suite **85/85 passed in 31.616 seconds** after eliminating duplicate inherited tests; targeted calendar/batch/security/concurrency module **13/13 passed in 2.109 seconds** after the last filter guard (includes the imported existing concurrency tests). PostgreSQL tests used the isolated test database, destroyed on completion, with sandbox escalation for timezone file access. Django check, migration drift and migration application checks passed. Frontend lint, TypeScript and production build passed; Git whitespace check passed. Browser interaction, accessibility and screenshots were not executed and remain acceptance blockers. No records/passwords/schema/dependencies or remote issues changed; no staging/commits/pushes.

### Stage 04B.4 UI and layout polish
Shared calendars now display Monday�Sunday headings (full names on wide layouts, abbreviations on narrower layouts), compact day numbers, muted adjacent-month dates and a compact green current-date circle. Full accessible date labels and aria-current remain available. Month headings use month/year; week headings show both complete boundary dates. Existing selection handlers and API date representations are unchanged.

The toolbar separates period navigation from view/assignment/submission actions. Date-range controls use bottom-aligned flexible rows, stacking at smaller widths. Shared sidebar layout fills available height and places sign-out below a divider at the bottom; a collapsible mobile menu keeps sign-out last. Grid borders, selected-cell backgrounds, draft styling, bounded scrollable entry areas and modal fieldsets use existing semantic tokens. No backend/API/business logic changes in this polish pass.

Developer-supplied Docker evidence (not independently executed by Codex): `docker compose build backend frontend`, `docker compose up -d --wait` and `docker compose ps` succeeded; PostgreSQL/backend healthy and frontend running (no frontend healthcheck configured). Docker Django system check reported zero issues, migration drift reported no changes, migration application check passed, and **85/85 backend tests passed in 14.889 seconds**.

Independent polish checks: frontend lint, TypeScript and production build passed; Git whitespace check passed. Backend tests were not rerun for presentation-only changes. Browser discovery was attempted, but the browser access host was unavailable (no connected browser tabs); no screenshot, viewport, keyboard or interaction pass is claimed. Native browser windows were detected but not controlled. Stage 04C must verify 320/390/768/1024/1440 widths, weekday alignment, crowded cells, drag/double-click/keyboard selection, modal focus, date-range alignment, mobile menu and bottom sign-out. Implementation is ready for that visual acceptance review, not a claim that acceptance testing has passed.

### Revised product decision: simplified Employee assignment modal
The previous per-date override form inside a single modal is superseded. The compact modal now contains exactly one category selector, duration selector and reason field. Assign applies these values to every explicitly selected date; different configurations are created through separate assignments. New assignments start with no category and Full Day; explicit Week Morning/Afternoon actions initialise that half-day. A selected-date summary handles single, consecutive and non-consecutive date lists, with a live total, singular/plural units, dynamic required-reason label and 500-character counter.

Editing a draft prepopulates the same fields and replaces only that date/half-day after validation. Cancel/Escape leaves original drafts intact. Existing individual removal in the complete draft summary preserves other assignments, including the opposite half-day, and recalculates totals. Assign remains local-only; final submission continues using the unchanged atomic batch API. No backend or Manager workspace changes in this revision.

Actual verification: lint, TypeScript, production build and whitespace checks passed. Dependency-free Node assertions executed the current assignment function with controlled state: shared values across dates, isolated editing, unchanged original data, mandatory whitespace-only reason rejection and exactly one field set passed. Browser interaction/mobile/focus verification and screenshots were not executed in this pass; the preceding browser discovery reported an unavailable browser access host. Remaining manual checks: one/five-date modal, repeated assignments, independent AM/PM edit/removal, cancel/Escape, draft totals, keyboard/mobile layout, Assign making no mutation request, and final batch submission. No backend rerun was needed for this frontend-only revision.

### Assignment modal: direct Unassign
New assignments show Assign leave with Cancel/Assign. Existing local drafts show Edit assigned leave with a red outlined Unassign action on the left and Cancel/green Save changes on the right. Unassign removes only the selected draft array entry, closes the dialog and updates all derived calendar/totals immediately; independent opposite-half assignments remain intact. It has no confirmation or API call. Persisted entries still open request details and never expose this modal action. Clear-all confirmation is unchanged.

Validation: lint, TypeScript and production build passed; targeted Node execution verified selected AM removal preserves PM and other dates, closes the modal, and does nothing in new-assignment mode. Git whitespace check passed. Browser visual checks were not repeated.

### Manager requests: semantic table correction
Manager Table view now uses a real HTML table with scoped column/row headings and one row per request: ID, Employee, category, date range, requested/approved decimal totals, status, Mauritius submission date and action. Pending rows link to Review; other statuses link to View at the unchanged detail route. A single white horizontally scrollable container retains the table at mobile widths, with aligned numeric columns, subtle separators/hover and existing semantic badges. Employee history cards and Manager Calendar are unchanged.

The Table heading and highlighted view switcher share a desktop row. Table filters align in a wrapping row, label status explicitly and provide Reset filters (Pending/all Employees/all categories). Matching count and current-page count are shown; existing validated pagination and server-side filters remain intact. No backend/contracts/dependencies changed. Frontend lint, TypeScript, production build and whitespace checks passed. Browser rendering/filter/pagination/mobile interaction and screenshots were not executed; prior browser access host was unavailable. Nothing staged or committed.


Historical status preceding Stage 04C (retained for evidence):
> **Status:** Stage 00 approved; Stage 01 development foundations implemented and locally verified on 16 December 2026 (Mauritius). Stage 02 database foundation is implemented: custom users, initial migrations, synthetic seed data and leave models. Targeted pre-commit remediation is implemented and locally verified against PostgreSQL (24 foundation tests passed). Stage 03 authentication and role routing are implemented and locally verified (37 backend tests, frontend checks and headless browser flows). Developer-confirmed Docker checks and all 11 manual authentication scenarios passed. Post-restart authentication remains unconfirmed; Stage 04A backend leave submission/review APIs are implemented and locally verified; Stage 04B frontend workflows and clean-checkout reproducibility remain outstanding, with clean-checkout verification scheduled for final project QA.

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
- **Authentication:** Django session-based authentication with CSRF protection including unauthenticated login; same-origin `/api/` forwarding from Next.js to Django (health and authentication locally verified). Cookie/origin forwarding and CSRF enforcement are covered by the Stage 03 checks below; no custom password hashing. Production HTTPS and cookie settings will be documented separately from local assessment setup.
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

Fresh-checkout build, startup and communication evidence is recorded in Stage 05B.3 above with attribution and limitations. The Dockerfiles run development servers, not production servers.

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

Custom users, leave models, initial migrations and synthetic accounts are implemented, with earlier local PostgreSQL verification recorded below. The explicit-role forward migration is applied and all 24 foundation tests pass against local PostgreSQL. Session authentication, login/logout and role landing pages are implemented; leave workflows are not implemented. Developer-confirmed Docker validation now includes all 21 migrations and all 37 backend tests. Clean-checkout reproducibility is outstanding and scheduled for final project QA; full leave-workflow testing remains outstanding.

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

Stage 00 completed and approved by the candidate on 16 December 2026: README, GitHub project board, issues and copyright notice reviewed; approximate planning effort reported as four hours. Repository and linked Kanban board created privately; planning files committed and 24 issues imported. Stage 01 foundation implementation and local infrastructure verification completed on 16 December 2026 (approximately three hours, candidate-reported). The candidate authorised documentation and merge-commit finalisation. Stage 02 now implements T06, T07 and the T10 database foundation; see the current local tracker and verification evidence below. T05 Docker migration checks are developer-confirmed; clean-checkout reproducibility, leave workflows and consolidated end-to-end QA remain pending. Stage 03 authentication verification is recorded below. No official company policy, production readiness, legal compliance, cloud deployment or full HR functionality is claimed. Review repository history for secrets, personal data, and recruitment correspondence before making public; submit via the prescribed channel only after candidate confirmation. See [NOTICE.md](NOTICE.md) for evaluation-only permissions.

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


## Stage 03 authentication and authorization (18 December 2026)

Initial repository state: clean working tree on `feat/data-models-authentication`; Stage 02 approved foundation committed as `89ec234`. Stage 03 adds no database migrations, dependencies, registration, password changes, JWTs or leave workflows. Existing models, seed data and all 24 foundation tests are preserved.

Local tracker: T08 authentication API and T09 login/role routing implemented and locally verified. Reusable role permissions are ready for T12/T14; team membership and object-level access remain work for those endpoints. T22 documentation updated. T05 Docker configuration/build/startup and migration checks are developer-confirmed. T21 authentication manual QA passed all 11 scenarios; post-restart authentication remains unconfirmed and consolidated leave-workflow QA remains outstanding. T23 clean-checkout reproducibility is outstanding and scheduled for final project QA. Remote GitHub issues/board were not modified; the original task table and discovery evidence remain historical planning records.

### API contract and flow

All endpoints use trailing slashes and JSON. Login takes `{"username":"employee01","password":"<assigned password>"}`. User output is limited to `id`, `username` and `role`; no password/hash, permissions or internal session identifiers are returned in JSON.

| Endpoint | Success | Authentication / CSRF |
|---|---|---|
| `GET /api/auth/csrf/` | 200 `{"csrfToken":"<masked token>"}`; sets CSRF cookie | Public |
| `POST /api/auth/login/` | 200 `{"user":{"id":1,"username":"?","role":"EMPLOYEE"},"csrfToken":"<rotated token>"}`; sets session cookie | Valid CSRF cookie and `X-CSRFToken` required even when anonymous |
| `GET /api/auth/me/` | 200 `{"user":{...}}` | Authenticated session required |
| `POST /api/auth/logout/` | 200 `{"detail":"Logged out."}`; flushes session and expires cookie | Authenticated session and valid CSRF required |

Errors use `{"error":{"code":"?","detail":...}}`. `detail` is a message or DRF validation details. Invalid/missing input or malformed JSON returns 400; bad credentials, inactive accounts and missing/expired sessions return 401; CSRF failures or cross-role permission failures return 403; unsupported methods return 405 and unsupported input media types return 415. A request with both missing CSRF and missing authentication may fail CSRF first (403). Bad credentials and inactive accounts share the same generic error. The session authentication subclass supplies a `WWW-Authenticate: Session` challenge so DRF distinguishes 401 from authenticated 403 responses.

Browser flow: fetch `/me/` with caching disabled; redirect anonymous users to `/login/` and authenticated users to `/employee/` or `/manager/` according to the server role. Before each POST, obtain a fresh masked CSRF token and send it in `X-CSRFToken`. Django login rotates the secret; the login response returns the rotated token, and the client obtains a fresh token before its next mutation. Logout flushes the server session and navigates to login. Passwords exist only in the form/request and are cleared after submission; no credentials or tokens are stored in localStorage.

### Decisions and security boundaries

- **D24:** Use Django `authenticate`, `login` and `logout` through DRF JSON views. Explicit `csrf_protect` on dispatch protects anonymous login as well as authenticated unsafe requests; middleware remains enabled. This follows the distinction in [DRF session authentication guidance](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication) and [Django's CSRF guidance](https://docs.djangoproject.com/en/5.2/howto/csrf/).
- **D25:** Keep the existing Next.js external rewrite. Browser requests remain same-origin, with session/CSRF cookies forwarded to Django and Set-Cookie returned to the browser. Exact trusted browser origins accommodate the internal proxy Host (`127.0.0.1:8000` locally, `backend:8000` in Compose). No CORS wildcard, cross-site cookie mode or forwarded-host trust is enabled.
- **D26:** DRF `IsAuthenticated`, `IsEmployee` and `IsManager` are reusable authorization checks. Employee/Manager permissions inspect the database user role and never elevate staff/superusers. Permission tests use test-only routes; no placeholder business endpoints are exposed. Frontend redirects are navigation controls, not the security boundary for future leave APIs.
- **D27:** Auth responses use `Cache-Control: no-store` (including errors), and the browser API client uses `cache: no-store`. Next.js prerenders only the public page shell; user identity is loaded in the browser. Full-page navigation on login/logout clears component state, while visibility and back/forward restoration recheck the session. Role interfaces show no simulated leave data.
- **D28:** Use system fonts instead of the starter's build-time Google Fonts downloads. The first production build failed on external font connectivity; the system-font build passes without that network dependency.

Session cookies remain HttpOnly, host-only, path `/`, SameSite=Lax. CSRF cookies are host-only and SameSite=Lax; the browser receives a masked token from the endpoint. Development HTTP uses non-Secure cookies. For production, deploy HTTPS, set `DJANGO_SECURE_COOKIES=1`, `DJANGO_DEBUG=0`, exact public `DJANGO_ALLOWED_HOSTS` and HTTPS `DJANGO_CSRF_TRUSTED_ORIGINS`, and configure HTTPS redirection/HSTS and proxy scheme handling for the actual trusted deployment topology. Do not blindly trust client-supplied forwarded headers. Production deployment and login rate limiting are not implemented or verified in this stage.

### Local and Docker configuration

`.env.example` documents `DJANGO_CSRF_TRUSTED_ORIGINS` (default `http://localhost:3000,http://127.0.0.1:3000`) and `DJANGO_SECURE_COOKIES` (default `0`). Use one browser hostname consistently; localhost and 127.0.0.1 have separate host-only cookies. Custom frontend ports require the exact origin in the backend environment. The CSRF cookie must accompany the token; a token alone is insufficient.

For local development, run `python scripts/django-local.py runserver 127.0.0.1:8000` with the backend environment activated, and `npm run dev` from `frontend/`. Start the existing PostgreSQL service first. Next.js defaults to `API_INTERNAL_URL=http://127.0.0.1:8000`. Sign in with the existing synthetic accounts documented under Stage 02. No reseeding or password resets are needed.

Compose passes the CSRF/secure-cookie settings to Django and retains `API_INTERNAL_URL=http://backend:8000` for Next.js and `POSTGRES_HOST=db` for Django. `backend` is allowed as an internal Host, not as a browser trusted origin. Rebuild images with `docker compose up -d --build --wait`, apply migrations with `docker compose exec backend python manage.py migrate`, and run `docker compose exec backend python manage.py test accounts leave_requests --noinput`. These are reproduction instructions, not Stage 03 Docker test results. Next.js rewrites are build-time configuration for a production build; set the intended API_INTERNAL_URL when building as well as when running.

### Actual validation

| Check | Result |
|---|---|
| `python scripts/django-local.py test accounts leave_requests --noinput` | 37 tests passed in 22.395 seconds: 24 foundation + 13 authentication tests; PostgreSQL test database cleaned up |
| CSRF test enforcement | All auth tests use `APIClient(enforce_csrf_checks=True)`; anonymous login, missing/invalid/stale tokens, rotation, origins and logout verified |
| Permission tests | Anonymous 401, both roles allowed/denied appropriately, supplied role ignored, superuser flag does not bypass role, inactive session rejected |
| `python scripts/django-local.py check` | Zero issues |
| `python scripts/django-local.py makemigrations --check --dry-run` | No changes detected |
| `python scripts/django-local.py migrate --check` | No unapplied migrations; no Stage 03 migration required |
| `npm run lint` / `npx tsc --noEmit` | Passed |
| `npm run build` | Passed after removing external font downloads; login/role routes generated successfully |
| Live HTTP through Next.js | Both employee01 and manager01: anonymous 401, CSRF cookie/header, hostile Origin rejection, HttpOnly session cookie forwarding, login, repeated `/me/`, stale-token rejection, rotated-token logout and subsequent 401 passed |
| Headless Chrome through Next.js | Both synthetic roles: real login form, refresh persistence, cross-role redirects, logout and post-logout 401 passed; anonymous redirect and invalid-credential feedback passed; 390px mobile layout had no horizontal overflow |
| Visual review | Mobile login screenshot inspected; labels, password field, loading/disabled buttons and error announcements implemented |
| Docker attempt | `docker compose version` unavailable: Docker CLI not installed/on PATH in this execution environment; no Stage 03 Compose build or container-flow pass claimed |
| Git review | Tracked and untracked Stage 03 changes reviewed; whitespace and private-environment value checks performed; no staging, commits or pushes |

Live integration used isolated ports 3001 (Next.js) and 8001 (Django), with `API_INTERNAL_URL=http://127.0.0.1:8001` and exact trusted origins for port 3001; existing services on 3000/8000 were left untouched. Chrome initially failed to start under the sandbox; browser checks then passed outside it using an isolated temporary profile. Browser automation was executed through Chrome DevTools with Node's built-in WebSocket support; no project dependencies were added. Local test processes were stopped after verification. Docker service addressing was inspected in configuration; only local proxy forwarding was executed.

Remaining verification (updated following developer confirmation below): post-restart authentication, clean-checkout setup scheduled for final project QA, full manual keyboard/screen-reader accessibility, production HTTPS cookies/proxy settings, and consolidated leave-workflow QA after Stage 04. Codex implemented and executed the checks above; effort was not recorded.


### Final Stage 03 review and remediation

The earlier execution records above are retained as historical evidence. The following additional results were supplied and confirmed by the developer, not independently executed by Codex inside Docker:

- Docker Compose configuration validation passed; backend and frontend images built and all three containers started successfully.
- Django system check inside Docker reported zero issues; all 21 migrations were applied; migration drift check detected no changes.
- All 37 backend tests passed inside Docker in 8.678 seconds.
- Frontend-proxied health endpoint returned HTTP 200; unauthenticated account endpoint returned HTTP 401; authentication responses had appropriate no-cache headers.
- All 11 manual browser scenarios passed: anonymous access, invalid credentials, Employee login, Employee refresh persistence, Employee restriction from Manager workspace, Employee logout, Manager login, Manager restriction from Employee workspace, Manager refresh persistence, Manager logout and mobile responsiveness.
- Docker Compose restart completed successfully. **Post-restart authentication remains unconfirmed.**

The final independent Codex pre-commit review found no Critical, High or Medium defects. Its independent checks passed: 37 backend tests in 24.562 seconds, zero Django system-check issues, all 21 migrations applied, no migration drift, frontend lint/type checking/production build and Git diff checks. Docker CLI was unavailable to Codex; this limitation does not negate the developer's Docker evidence.

The three Low findings are addressed: session-restoration requests now track their loading state independently of screen readiness so a failed request clears aria-busy while retaining error/retry behaviour; loading labels use plain progress punctuation; this documentation attributes the latest verification evidence and updates current status/tracking. T08/T09 implementation and authentication QA are complete, T22 documentation is updated, and T23 clean-checkout reproducibility remains scheduled for final project QA. No remote issues were updated.

Final remediation validation by Codex: `npm run lint`, `npx tsc --noEmit`, `npm run build` and `git diff --check` passed. Targeted checks executed the restoration function with controlled rejected promises and verified pending/failed loading state, stale-request handling and retention of the reload retry control. Browser/screen-reader testing was not repeated for this presentation-only correction. Backend files were unchanged, so the backend suite was not rerun.


## Stage 04A backend leave workflows

Initial state: clean `feat/leave-management-workflows` at `d3ec1e1`, containing merged foundation `89ec234` and authentication `4370b34`. Employee submission/history/detail and current-team manager list/detail/atomic review are implemented. No schema, dependency, frontend or synthetic password changes were needed.

See [Stage 04A API contracts](docs/stage-04a-api.md) for all routes, complete payload examples, filters/pagination, errors, decimal serialization, business rules, authorization, transaction strategy and Python/Django concepts. Serializers define strict input/output contracts, services own validation and transactions, and views enforce permissions and scoped reads. Derived statuses/totals remain model properties. All operations use the approved Django session/CSRF mechanisms.

Local tracker: T11 validation/overlap prevention, T12 employee APIs and T14 manager review APIs are implemented and locally tested. T13/T15 frontend workflows remain Stage 04B; consolidated end-to-end QA and separately approved later enhancements remain Stage 04C/final QA. T22 documentation updated. T23 clean-checkout reproducibility remains outstanding and scheduled for final project QA. Remote issues were not updated. Earlier stage statements above describe historical progress.

Independent Codex verification:

- `python scripts/django-local.py check`: zero issues.
- `python scripts/django-local.py makemigrations --check --dry-run`: no changes detected.
- `python scripts/django-local.py migrate --check`: passed; no unapplied migrations, and no Stage 04A migration generated.
- `python scripts/django-local.py test accounts leave_requests --noinput`: **64 tests passed in 30.119 seconds**, including the original 37 and 27 workflow tests. Both PostgreSQL concurrency tests passed: competing overlapping submissions yield one save/one conflict; competing reviews yield one save/one conflict.
- Initial sandbox run failed because access to installed tzdata files was denied. The successful run used the same local interpreter/PostgreSQL database outside the sandbox; no dependency change or timezone substitution was made.
- `docker compose version`: unavailable because the Docker CLI is not accessible in this execution environment. Stage 04A container execution remains unverified; earlier developer-confirmed Docker results are preserved separately.

Commands used `backend/.venv/Scripts/python.exe`. Tests create and clean up only Django's test database; no existing application records/passwords or volumes were reset. Stage 04A has no browser/frontend verification claim. Production deployment, clean-checkout setup and full frontend-to-backend leave-workflow QA remain outstanding. No files staged, committed, pushed or merged.

Final targeted concurrency rerun: `python scripts/django-local.py test leave_requests.test_workflows.ConcurrencyTests --noinput` passed both tests in 0.527 seconds against PostgreSQL. `git diff --check` passed; all eight changed/untracked files were reviewed for syntax, unintended artifacts and private environment values.


### Stage 04A final remediation

The independent pre-commit review found two Medium issues (internal-host pagination links and mixed-state serialization during concurrent review) and one Low test-quality issue (unproven lock contention). All three are corrected; see [the remediation details and API contract](docs/stage-04a-api.md#pre-commit-remediation-response-consistency-and-verification).

Both listings now return relative same-origin pagination links. Response queries materialize parent metadata, date records and filter predicates in one PostgreSQL statement; existing model derivations and nested serialization reuse that collection. The concurrency tests verify real blocking with distinct backend PIDs and pg_blocking_pids before releasing the holder. No schema, dependency, security configuration or frontend changes were made.

Developer-supplied pre-remediation Docker verification: backend image built; backend recreated and healthy; PostgreSQL healthy; frontend running; system check zero issues; migration drift absent; migration application check passed; **64/64 tests in 11.649 seconds** and **2/2 targeted concurrency tests in 0.329 seconds**. Earlier independent Codex review passed 64 tests in 26.601 seconds before PostgreSQL became unavailable for additional probes. These historical results are retained and are separate from the post-remediation checks below.

Independent post-remediation validation using the local Django utility and PostgreSQL: system check zero issues, no migration drift, migration application check passed, and **74/74 backend tests passed in 32.914 seconds**. All existing 64 tests remain, with ten new pagination, serialization and role regression tests. Timezone-file sandbox restrictions require running PostgreSQL tests outside the sandbox. Docker CLI is still unavailable to Codex.

Local tracker: T11/T12/T14 remediation implemented and locally verified; T22 API/documentation updated. Actual proxied pagination and post-remediation Docker verification remain outstanding for developer-side testing. T13/T15 frontend implementation remains Stage 04B; later approved enhancements and full workflow QA remain Stage 04C/final QA. T23 clean-checkout reproducibility remains outstanding. No post-remediation proxy or Docker pass is claimed. No files staged, committed, pushed or merged; remote issues unchanged.

Targeted post-remediation command: `python scripts/django-local.py test leave_requests.test_responses.PaginationTests leave_requests.test_responses.SnapshotTests leave_requests.test_responses.InterleavingTests leave_requests.test_workflows.ConcurrencyTests --noinput` passed **11/11 tests in 4.164 seconds**. Final `git diff --check` and changed/untracked-file content review passed.

## Stage 04C business enhancements
Clean starting state verified: feat/leave-management-workflows at d8a29f2. Employee/Manager root routes now display backend-calculated all-time dashboards, with Overview navigation and existing request/calendar links retained. Counts are requests; approved-day totals include half-days and approved portions of mixed requests, exclude cancelled requests and do not represent entitlements.

Employee details offer confirmed cancellation with an optional 500-character reason only for entirely pending requests. The returned persisted outcome refreshes details and announces success; history/calendar retain cancellation metadata. Cancellation never deletes records and uses the same employee-first atomic locking as review. Pending reviews show other team members' approved matching dates with duration and username only. Approve all/Reject all change draft decisions; individual edits, rejection reasons and final atomic confirmation remain required.

Implementation uses existing model fields/derived status rules, response snapshots, permissions and CSRF transport. No migrations, new dependencies, credential changes or normal-record resets. API contracts are in docs/stage-04a-api.md. T13/T15 enhancements implemented; T22 documentation updated; browser QA and T23 clean-checkout verification remain outstanding. Dashboard history materialization is a scalability limitation; team count is a separate query. Cancellation conflicts display errors and can be followed by the existing detail reload control.

Manual QA: confirm dashboard zero/populated/half-day/partial/cancelled totals and role scope; cancel own pending request with/without reason, retry finalized/cancelled/out-of-scope IDs, resubmit freed dates; race manager review and employee cancellation; inspect advisory full/AM/PM entries with mixed requests and cross-team isolation; test shortcuts followed by individual edits and mandatory rejection comments; check session expiry, CSRF errors, keyboard/modal focus, responsive widths and calendar/history refresh after cancellation. Browser/Docker integration and screenshots were not executed for Stage 04C; prior developer-supplied Docker evidence remains separate.

Actual Stage 04C validation: `backend/.venv/Scripts/python.exe scripts/django-local.py check` passed with zero issues; `makemigrations --check --dry-run` reported no changes; `migrate --check` passed. Full `test accounts leave_requests --noinput`: **93/93 passed in 37.988 seconds** (original 85 plus eight new tests). Targeted `test leave_requests.test_enhancements.EnhancementTests leave_requests.test_enhancements.CancellationConcurrencyTests --noinput`: **8/8 passed in 1.617 seconds**. Tests ran outside the sandbox to read timezone files, using Django's isolated PostgreSQL test database, destroyed after each run. `npm.cmd --prefix frontend run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build` and `git diff --check` passed. No browser or Stage 04C Docker pass claimed. No staging/commit/push/merge or remote issue changes.

### Stage 04C pre-commit remediation
Developer-supplied evidence (not independently executed here): Docker backend/frontend builds, startup, Django system/migration checks, 93/93 backend tests and 10/10 targeted enhancement tests passed.

Cancellation 409 now enters refresh-only recovery: retrieve latest details, update parent status/actions, explain the conflict, and close the modal. If retrieval fails, retain the modal and offer Retry refresh; no further cancellation POST is sent. A synchronous action lock and disabled controls cover both mutation and refresh. Successful cancellation and successful conflict refresh explicitly focus the surviving request heading after rendering. This supersedes the earlier inaccurate statement that the parent Reload latest control handled cancellation errors.

Dashboard rendering now uses only the validated supported status keys, ignoring unexpected entries. Five added backend tests cover another employee's existing request, wrong-role cancellation with valid CSRF, populated cross-team dashboard isolation, empty Employee dashboard, and availability self/cancelled/cross-team exclusions with Full/AM/PM durations. All prior 93 tests remain.

Removed the 1100px workspace cap: main content fills its sidebar-aware grid column while retaining min-width:0 and internal table scrolling. Calendar/table widths follow available content; dashboard grid columns shrink safely on narrow screens. Existing login/dialog limits and content padding remain. No viewport-width arithmetic, dependencies or migrations introduced.

Independent validation: full suite **98/98 passed in 32.170 seconds**; targeted enhancement module **15/15 passed in 2.885 seconds** (includes imported original concurrency cases). Django system check zero issues; migration drift absent; migration application check passed. Frontend lint, TypeScript, production build and Git whitespace checks passed. Node regression execution verified unknown dashboard entry exclusion and cancellation 409 followed by failed GET/retry GET without repeating POST. Tests used isolated PostgreSQL test databases, destroyed afterward. Browser discovery retried: both native pipe and browser access host unavailable. Widths 320/390/768/1024/1440/1920 and keyboard focus remain manual QA; no browser screenshots or responsive pass claimed. No normal records/passwords changed; nothing staged or committed.
