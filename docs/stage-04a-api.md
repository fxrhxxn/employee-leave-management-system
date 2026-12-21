# Stage 04A API contract

All routes require the existing session cookie. POST requests also require the current CSRF cookie and X-CSRFToken header (obtain from /api/auth/csrf/). Requests and responses are JSON. Responses disable caching. User identity always comes from the session. Unknown fields, including ownership/reviewer/status/timestamp overrides, return 400.

## Endpoints

| Method | Path | Result |
|---|---|---|
| POST | /api/employee/leave-requests/ | 201 request detail |
| GET | /api/employee/leave-requests/ | 200 own history |
| GET | /api/employee/leave-requests/{id}/ | 200 own detail |
| GET | /api/manager/leave-requests/ | 200 current team's requests |
| GET | /api/manager/leave-requests/{id}/ | 200 current team's detail |
| POST | /api/manager/leave-requests/{id}/review/ | 200 updated detail |

Both lists are ordered by submitted_at descending, then ID descending. Dates are ascending. Lists use page-number pagination, 20 requests per page: `?page=2`. Non-null next/previous links are relative same-origin paths, for example `/api/manager/leave-requests/?page=2&status=pending`; query parameter ordering is not significant. Follow these links against the frontend origin. Query parameters are preserved and unavailable links are null. Manager lists accept `status=all` (default), `pending` or `processed`. Pending matches non-cancelled derived Pending requests (including legacy empty/mixed pending records); processed means non-cancelled requests with dates and no pending decisions. Cancelled records appear only in all. Legacy empty or partly decided requests remain readable but cannot be reviewed by this API. Unknown status filters return 400.

## Submission

Dates below are illustrative: use dates valid relative to Mauritius today.

```json
{"category":"LOCAL","explanation":"Family plans","dates":[{"date":"2026-12-21","duration":"FULL"},{"date":"2026-12-22","duration":"AM"}]}
```

Example successful response (201); the same detail shape is returned by both detail endpoints and a successful review:

```json
{"id":12,"employee":3,"employee_username":"employee01","category":"LOCAL","explanation":"Family plans","submitted_at":"2026-12-20T10:00:00+04:00","cancelled_at":null,"cancellation_reason":"","status":"PENDING","start_date":"2026-12-21","end_date":"2026-12-22","total_days":"1.5","approved_days":"0.0","dates":[{"id":21,"date":"2026-12-21","duration":"FULL","decision":"PENDING","reviewer":null,"decided_at":null,"comment":""},{"id":22,"date":"2026-12-22","duration":"AM","decision":"PENDING","reviewer":null,"decided_at":null,"comment":""}]}
```

Totals are decimal **strings with one fractional digit**, never binary floating-point quantities. Dates use ISO YYYY-MM-DD; timestamps are ISO 8601 with timezone offset. IDs are integers, reviewer is an integer ID or null. No passwords or permission flags are returned.

Employee history and manager `?status=pending` share this envelope (each results entry is a complete detail object as above):

```json
{"count":0,"next":null,"previous":null,"results":[]}
```

## Review examples

Supply the date record IDs from detail, not calendar dates. Every date must appear exactly once.

Fully approved:
```json
{"decisions":[{"id":21,"decision":"APPROVED"},{"id":22,"decision":"APPROVED","comment":"Confirmed"}]}
```
Result: status APPROVED, approved_days "1.5".

Fully rejected:
```json
{"decisions":[{"id":21,"decision":"REJECTED","comment":"Coverage required"},{"id":22,"decision":"REJECTED","comment":"Coverage required"}]}
```
Result: status REJECTED, approved_days "0.0".

Partially approved:
```json
{"decisions":[{"id":21,"decision":"APPROVED"},{"id":22,"decision":"REJECTED","comment":"Coverage required"}]}
```
Result: status PARTIALLY_APPROVED, approved_days "1.0". Each saved date contains the session manager's reviewer ID and the same backend-generated decided_at timestamp. Employee detail subsequently exposes these saved outcomes and comments. Each example is an alternative first review, not a sequence of edits.

## Errors

400 validation example:
```json
{"error":{"code":"invalid","detail":{"dates":"Dates must be unique and consecutive."}}}
```
401 anonymous example:
```json
{"error":{"code":"not_authenticated","detail":{"detail":"Authentication credentials were not provided."}}}
```
403 means wrong role or CSRF failure. DRF session CSRF failures use permission_denied with a detail message. Out-of-scope and nonexistent IDs both return 404 with the same not_found error shape. No existence details are exposed. Unsupported methods return 405; non-JSON POST bodies return 415.

409 repeated/cancelled/partly processed review:
```json
{"error":{"code":"conflict","detail":{"detail":"Only entirely pending, non-cancelled requests can be reviewed."}}}
```
Overlapping submissions also return 409, with a generic overlap explanation. Field validation details may be nested objects/lists. Clients should branch on HTTP status and error.code and render field errors safely.

## Rules and transactions

Services validate category, 1-90 unique consecutive calendar dates, each FULL/AM/PM duration, and a 500-character maximum explanation. Unsorted input is normalized to date order. Weekends/holidays count. Today is valid for every category. Only SICK/ABSENCE may include dates up to 30 calendar days before Django timezone.localdate(); mixed past/future is accepted. OTHER/ABSENCE require non-whitespace text. Comments also have a 500-character maximum; rejection always requires non-whitespace text. Whitespace counts toward the length boundary.

Proposed overlap interpretation: FULL conflicts with FULL/AM/PM, AM conflicts with FULL/AM, PM conflicts with FULL/PM, and opposite halves are compatible. Only pending/approved date decisions on non-cancelled requests block submission. Rejected dates and cancelled requests release slots. No balance rules apply.

Both services use transaction.atomic and lock the employee row first with select_for_update. Submission checks conflicts after taking this stable lock, so even an initially empty schedule is protected. Review scopes the lookup, locks the employee, rechecks current assignment, then locks the request and its dates. It validates every decision before saving any. Concurrent same-employee operations serialize; different employees remain independent. All workflow writes must follow this protocol, including future cancellation and reassignment services. Direct SQL/bulk writes bypass these service guarantees. Administrative role/assignment mutation APIs are not part of this stage.

No schema change is needed. Existing derived model properties remain authoritative. Permissions check application roles without staff/superuser bypass. DRF session authentication enforces CSRF for authenticated unsafe operations; anonymous requests cannot mutate anything. No new registration, cancellation or deletion endpoint exists.

## Implementation concepts

Serializers parse JSON into typed dates and validated choices; services enforce cross-record business rules. QuerySets scope readable records before lookup. transaction.atomic commits an operation completely or rolls it back; select_for_update holds row locks until transaction completion. PostgreSQL TransactionTestCase tests use separate thread-local database connections to exercise competing operations. Test-only failure injection checks rollback without altering production error handling.

## Decisions and limits

D29: employee-first locking for submission and review, with no schema migration or new dependencies. D30: strict input fields, decimal strings, 20-item pages, all/pending/processed filters, 400 validation, 404 scope hiding and 409 state/overlap conflicts. These contract details were implementation choices within the approved scope. Output reuses the model derivation rules over one materialized collection of date rows; response loading is described below.

Stage 04B must build employee and manager interfaces against these contracts. Stage 04C/final QA must integrate the complete browser workflow and any separately approved enhancements. Cancellation, calendars, statistics, notifications, PWA and balances remain unimplemented. Clean-checkout verification remains scheduled for final QA. Stage 04A container verification must be distinguished from earlier developer-confirmed Stage 03 Docker evidence.


## Pre-commit remediation: response consistency and verification

The Medium pagination finding is resolved by reusable RelativePageNumberPagination: DRF still computes page numbers and query parameters, then only scheme/authority are stripped. Both listings keep 20-item pages and the count/next/previous/results envelope. No host, proxy or security setting was relaxed.

The Medium read-consistency finding is resolved with PostgreSQL ArraySubquery/JSONObject in response_requests(). A single SELECT loads the parent, employee identity, ordered date records and manager filter predicates from the same statement snapshot. RequestOutput materializes that array once on a response-only model copy; existing model properties and nested date output consume this same collection. The public model properties remain live for ordinary model instances. No duplicate status/total rules were introduced. Submission/review results also reload their response snapshot in one statement. No transaction-isolation changes, read locks or schema changes are needed.

A concurrent review can yield a complete pre-review or complete post-review representation, never mixed status/totals/date decisions. Manager pending/processed predicates and returned rows are evaluated by that same SELECT. The paginator's count uses a separate statement: concurrent changes can affect counts/page membership between statements or successive page requests, as with ordinary page-number pagination; this does not permit a returned row to contradict its status filter. No cross-page snapshot token is promised.

The date collection is correlated in SQL using existing request/date indexing. Response serialization uses one SELECT for an entire result page (in addition to count/authentication queries), avoiding per-request date queries. Query-count regression tests cover the serializer; snapshot reads remain PostgreSQL-specific, consistent with the approved stack.

The Low concurrency-test finding is resolved: the holder keeps the employee lock in an outer transaction after its write, the waiter runs on a distinct PostgreSQL backend PID, and the coordinator verifies pg_blocking_pids identifies the holder before releasing it. Events, bounded polling and database lock timeouts ensure the outcome is based on observed lock contention, not assumed thread scheduling. Both operations still assert one save, one conflict and the final persisted state. Connections are closed and holder release occurs in finally blocks.

Additional tests cover wrong-role POST/detail operations, relative pagination under an internal backend Host, following next/previous links, preserved filters, all derived response states, query counts and four controlled read/review interleavings on independent connections (employee/manager details and lists). The original object-scope and CSRF tests remain in place.

Developer-confirmed **pre-remediation** Docker evidence: backend image built, backend recreated/healthy, PostgreSQL healthy, frontend running; zero system-check issues, no migration drift, migration application check passed; 64 tests passed in 11.649 seconds and two concurrency tests passed in 0.329 seconds. These results are not post-remediation Docker evidence.

Independent post-remediation local PostgreSQL validation: full suite **74/74 passed in 32.914 seconds**, preserving the existing 64 tests and adding ten regression tests. System check, migration drift and migration application checks passed. Docker CLI remains unavailable to Codex. Actual Next.js-proxied pagination checks and post-remediation Docker verification remain outstanding for developer-side testing; APIClient relative-link following is not a proxy execution claim.

Targeted post-remediation command: `python scripts/django-local.py test leave_requests.test_responses.PaginationTests leave_requests.test_responses.SnapshotTests leave_requests.test_responses.InterleavingTests leave_requests.test_workflows.ConcurrencyTests --noinput` passed **11/11 tests in 4.164 seconds**. Final `git diff --check` and changed/untracked-file content review passed.

## Stage 04B.2 calendar API (implementation under review)

POST `/api/employee/leave-requests/batch/`: `{ "assignments": [{"date":"2026-12-21","duration":"AM","category":"LOCAL","explanation":""}] }`. Strict fields; 1–180 assignments. Returns 201 `{ "results": [existing request-detail objects] }`. No ownership or review fields accepted. Sort by category, exact explanation, date, duration; append to the first matching category/reason group ending on the previous date. Otherwise start a group. Opposite halves remain separate entries/requests when on the same date. Groups over 90 dates fail rather than being split. One outer atomic transaction locks the employee before calling the existing submission service for each group. Any error rolls back every generated request; existing overlap and retrospective rules apply. No automatic retry or idempotency guarantee.

GET `/api/employee/leave-requests/calendar/?start=YYYY-MM-DD&end=YYYY-MM-DD` and `/api/manager/leave-requests/calendar/` return `{ "entries": [...] }` for 1–42 inclusive calendar dates. Entry fields: id (request ID), employee, employee_username, category, status (whole request), cancelled_at, date, duration, decision (individual date). Reasons are omitted. Manager accepts status=all|pending|processed, optional category and employee ID; Employee accepts optional category. Team/ownership scope applies before range selection. Full snapshot dates determine request status before visible dates are selected, preserving cross-period statuses. Responses disable caching and use existing session authentication, CSRF and error envelopes. No migrations.

## Stage 04B.3 manager filter extension
GET `/api/manager/employees/` returns `{ "employees": [{"id": 3, "username": "employee01"}] }`, ordered by username and restricted to currently assigned Employees. Manager role required; staff/superuser flags do not bypass it; no-store response.

Manager list and calendar accept optional `employee` (positive assigned Employee ID) and `category` (LOCAL/SICK/ABSENCE/OTHER). Invalid/out-of-team IDs and invalid categories return 400. Omitted parameters retain previous behavior. Filters apply server-side before pagination/range output; relative pagination preserves them. Calendar retains its 1–42-day window and whole-request status snapshot.

## Stage 04C APIs

All endpoints retain session authentication, role permissions, no-store responses and the established error envelope. POST requires CSRF.

- POST `/api/employee/leave-requests/{id}/cancel/`: optional `{"cancellation_reason":"..."}` (max 500 characters; unknown fields rejected). Returns the existing request-detail shape. Only the owner can cancel an entirely pending, nonempty, non-cancelled request. Inaccessible IDs return 404; wrong roles 403; invalid input 400; finalized/repeated cancellation 409. No rows are deleted. Employee-first locking, then request/date locks, serializes cancellation with review/submission. Cancellation releases overlap reservations via the existing cancelled_at rule.
- GET `/api/employee/dashboard/` and `/api/manager/dashboard/`: `{"period":"all_time","request_counts":{"PENDING":0,"APPROVED":0,"PARTIALLY_APPROVED":0,"REJECTED":0,"CANCELLED":0},"approved_days":"0.0"}`. Manager adds integer `team_members`. Scoped snapshot request output supplies derived statuses and exact decimal totals; cancelled leave contributes zero approved days. Manager UI omits the cancelled count, though it remains present in the response. Counts and days are all-time, not entitlement balances. Team-member count is a separate query, not a transaction-wide snapshot.
- GET `/api/manager/leave-requests/{id}/availability/`: `{"entries":[{"date":"2026-12-21","duration":"AM","username":"employee02"}]}`. Target request must belong to current team. Only other team employees' approved individual dates on target dates appear; cancelled/pending/rejected leave is excluded. Approved portions of mixed requests are included. No reasons/comments are exposed. Advisory only; no decision restriction.

Dashboards currently materialize scoped request snapshots in Python to reuse authoritative model derivations. This avoids inconsistent duplicate business rules but should be optimized for very large histories before production scale.
