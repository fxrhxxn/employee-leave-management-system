"use client";
import { useEffect, useRef, useState } from "react";
import TeamFilters from "./team-filters";
import Link from "next/link";
import { Category, Duration, labels, today, range, validLeave } from "@/lib/leave";
type Assignment = { date: string; category: Category; duration: Duration; explanation: string };
type Entry = {
  id: number;
  employee_username: string;
  category: Category;
  date: string;
  duration: Duration;
  status: string;
  decision: string;
  cancelled_at: string | null;
};
const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const dateLabel = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(
    new Date(day + "T00:00:00Z"),
  );
function selectedSummary(values: string[]) {
  const dates = [...new Set(values)].sort();
  if (!dates.length) return "No dates selected";
  if (dates.length === 1)
    return (
      "Selected date: " +
      dateLabel(dates[0], { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    );
  const consecutive = dates.every(
    (d, i) => i === 0 || Date.parse(d) - Date.parse(dates[i - 1]) === 86400000,
  );
  return (
    "Selected dates: " +
    (consecutive
      ? dateLabel(dates[0], { day: "numeric", month: "long", year: "numeric" }) +
        " ? " +
        dateLabel(dates[dates.length - 1], { day: "numeric", month: "long", year: "numeric" })
      : dates
          .map((d) => dateLabel(d, { day: "numeric", month: "short", year: "numeric" }))
          .join(", ")) +
    " (" +
    dates.length +
    " calendar dates)"
  );
}
const shift = (date: string, n: number) =>
  new Date(Date.parse(date + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const compare = (a: string, b: string) => {
  const x = Array.from(a),
    y = Array.from(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
    if (d) return d;
  }
  return x.length - y.length;
};
function group(items: Assignment[]) {
  const groups: Assignment[][] = [];
  for (const item of [...items].sort(
    (a, b) =>
      compare(a.category, b.category) ||
      compare(a.explanation, b.explanation) ||
      compare(a.date, b.date) ||
      compare(a.duration, b.duration),
  )) {
    const g = groups.find(
      (g) =>
        g[0].category === item.category &&
        g[0].explanation === item.explanation &&
        shift(g[g.length - 1].date, 1) === item.date,
    );
    if (g) g.push(item);
    else groups.push([item]);
  }
  return groups;
}
async function api(path: string, body?: object) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (body) {
    const csrf = await fetch("/api/auth/csrf/", { cache: "no-store" });
    const token = await csrf.json();
    if (!csrf.ok || typeof token.csrfToken !== "string")
      throw new Error("Security check failed. Reload your session.");
    headers["X-CSRFToken"] = token.csrfToken;
  }
  const response = await fetch(path, {
    cache: "no-store",
    credentials: "same-origin",
    headers,
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
  });
  if (response.status === 401) {
    window.location.replace("/login/");
    throw new Error("Your session ended.");
  }
  if (!response.ok)
    throw new Error(
      response.status === 409
        ? "Leave overlaps existing assignments. Review your draft."
        : response.status === 400
          ? "Check categories, reasons, date limits and overlapping draft assignments."
          : "Unable to complete the request. Check your history before retrying a submission.",
    );
  const data = await response.json();
  if (body) {
    if (!Array.isArray(data?.results) || !data.results.length || !data.results.every(validLeave))
      throw new Error("Unexpected submission response. Check history before retrying.");
  } else if (
    !Array.isArray(data?.entries) ||
    !data.entries.every(
      (e: Entry) =>
        e !== null &&
        typeof e === "object" &&
        Number.isSafeInteger(e.id) &&
        e.id > 0 &&
        typeof e.employee_username === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
        ["LOCAL", "SICK", "OTHER", "ABSENCE"].includes(e.category) &&
        ["FULL", "AM", "PM"].includes(e.duration) &&
        ["PENDING", "APPROVED", "REJECTED", "PARTIALLY_APPROVED", "CANCELLED"].includes(e.status) &&
        ["PENDING", "APPROVED", "REJECTED"].includes(e.decision) &&
        (e.cancelled_at === null || typeof e.cancelled_at === "string"),
    )
  )
    throw new Error("Unexpected calendar response.");
  return data;
}
export default function LeaveCalendar({ manager = false }: { manager?: boolean }) {
  const [anchor, setAnchor] = useState(today),
    [view, setView] = useState("month"),
    [start, setStart] = useState(today),
    [end, setEnd] = useState(today),
    [draft, setDraft] = useState<Assignment[]>([]),
    [editing, setEditing] = useState<Assignment[]>([]),
    [entries, setEntries] = useState<Entry[]>([]),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [loading, setLoading] = useState(false),
    [busy, setBusy] = useState(false),
    [revision, setRevision] = useState(0),
    [status, setStatus] = useState("all"),
    [category, setCategory] = useState(""),
    [bulk, setBulk] = useState(""),
    [reason, setReason] = useState(""),
    [duration, setDuration] = useState<Duration>("FULL");
  const [employee, setEmployee] = useState("");
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const review = useRef<HTMLDialogElement>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    drag = useRef<string | null>(null),
    lock = useRef(false);
  const first = view === "month" ? anchor.slice(0, 7) + "-01" : anchor;
  const offset = (new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7;
  const from = shift(first, -offset),
    to = shift(from, view === "month" ? 41 : 6),
    days = range(from, to);
  const endpoint = `/api/${manager ? "manager" : "employee"}/leave-requests/calendar/?start=${from}&end=${to}${manager ? "&status=" + status : ""}${category ? "&category=" + category : ""}${employee ? "&employee=" + employee : ""}`;
  useEffect(() => {
    let active = true;
    api(endpoint)
      .then((data) => {
        if (!Array.isArray(data.entries)) throw new Error("Unexpected calendar response.");
        if (active) {
          setEntries(data.entries);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [endpoint, revision]);
  useEffect(() => {
    if (!draft.length) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft.length]);
  function navigate(n: number) {
    setLoading(true);
    setError("");
    if (view === "week") setAnchor(shift(anchor, n * 7));
    else {
      const date = new Date(anchor.slice(0, 7) + "-01T00:00:00Z");
      date.setUTCMonth(date.getUTCMonth() + n);
      setAnchor(date.toISOString().slice(0, 10));
    }
  }
  function open() {
    setEditIndex(null);
    const selected = range(start < end ? start : end, start < end ? end : start);
    if (!selected.length) {
      setError("Select 1–90 consecutive dates.");
      return;
    }
    setEditing(
      selected.map((date) => ({
        date,
        category: "" as Category,
        duration: "FULL",
        explanation: "",
      })),
    );
    setBulk("");
    setReason("");
    setDuration("FULL");
    setError("");
    dialog.current?.showModal();
  }
  function assign() {
    const proposed = editing.map((d) => ({
      ...d,
      category: bulk as Category,
      duration,
      explanation: reason,
    }));
    if (
      !proposed.length ||
      !["LOCAL", "SICK", "ABSENCE", "OTHER"].includes(bulk) ||
      !["FULL", "AM", "PM"].includes(duration)
    ) {
      setError("Select dates, a leave category and a duration.");
      return;
    }
    if (
      proposed.some(
        (a) =>
          !a.category ||
          a.explanation.length > 500 ||
          (["OTHER", "ABSENCE"].includes(a.category) && !a.explanation.trim()) ||
          a.date < shift(today(), ["SICK", "ABSENCE"].includes(a.category) ? -30 : 0),
      )
    ) {
      setError("Choose each category, provide required reasons and check retrospective dates.");
      return;
    }
    const combined = [...draft.filter((_, i) => i !== editIndex), ...proposed];
    if (
      combined.some((a, i) =>
        combined.some(
          (b, j) =>
            j < i &&
            a.date === b.date &&
            (a.duration === "FULL" || b.duration === "FULL" || a.duration === b.duration),
        ),
      ) ||
      proposed.some((a) =>
        entries.some(
          (b) =>
            a.date === b.date &&
            !b.cancelled_at &&
            ["PENDING", "APPROVED"].includes(b.decision) &&
            (a.duration === "FULL" || b.duration === "FULL" || a.duration === b.duration),
        ),
      )
    ) {
      setError(
        "Conflicting assignments. Remove the existing draft entry or choose a different half-day.",
      );
      return;
    }
    if (combined.length > 180 || group(combined).some((g) => g.length > 90)) {
      setError("Maximum 180 assignments and 90 consecutive dates per request.");
      return;
    }
    setDraft(combined);
    setError("");
    dialog.current?.close();
  }
  function unassign() {
    if (editIndex === null) return;
    setDraft((current) => current.filter((_, index) => index !== editIndex));
    setError("");
    dialog.current?.close();
    setEditIndex(null);
    setEditing([]);
  }
  async function submit() {
    if (lock.current || !draft.length) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await api("/api/employee/leave-requests/batch/", { assignments: draft });
      review.current?.close();
      setDraft([]);
      setNotice("All requests submitted successfully.");
      setRevision(revision + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section aria-busy={busy || loading}>
      <h1>{manager ? "Team leave calendar" : "Plan leave"}</h1>
      <div className="calendar-toolbar">
        <div className="calendar-navigation">
          <button onClick={() => setAnchor(today())}>Today</button>
          <button aria-label="Previous calendar period" onClick={() => navigate(-1)}>
            Previous
          </button>
          <button aria-label="Next calendar period" onClick={() => navigate(1)}>
            Next
          </button>
          <h2 aria-live="polite">
            {view === "month"
              ? dateLabel(anchor, { month: "long", year: "numeric" })
              : dateLabel(from, { day: "numeric", month: "short", year: "numeric" }) +
                " ? " +
                dateLabel(to, { day: "numeric", month: "short", year: "numeric" })}
          </h2>
        </div>
        <div className="calendar-toolbar-actions">
          <label>
            View
            <select value={view} onChange={(e) => setView(e.target.value)}>
              <option value="month">Month</option>
              <option value="week">Week</option>
            </select>
          </label>
          {!manager && (
            <>
              <button
                disabled={
                  busy || !range(start < end ? start : end, start < end ? end : start).length
                }
                onClick={open}
              >
                New Leave Request
              </button>
              <button
                className="auth-button"
                disabled={!draft.length || busy}
                onClick={() => review.current?.showModal()}
              >
                Submit Request
              </button>
            </>
          )}
        </div>
      </div>
      {manager && (
        <>
          <TeamFilters
            employee={employee}
            category={category}
            onChange={(e, c) => {
              setEmployee(e);
              setCategory(c);
            }}
          />
          <div className="actions">
            <label>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {["all", "pending", "processed"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {notice && (
        <p role="status">
          {notice} <Link href="/employee/requests/">My requests</Link>
        </p>
      )}
      {!manager && (
        <div className="calendar-range">
          <label>
            Selection start
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label>
            Selection end
            <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
          <button
            disabled={busy || !range(start < end ? start : end, start < end ? end : start).length}
            onClick={open}
          >
            Configure selected dates
          </button>
        </div>
      )}
      <div
        className="leave-calendar"
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerLeave={() => {
          drag.current = null;
        }}
      >
        {weekdays.map((name) => (
          <div className="calendar-weekday" key={name}>
            <span className="weekday-full">{name}</span>
            <abbr className="weekday-short" title={name}>
              {name.slice(0, 3)}
            </abbr>
          </div>
        ))}
        {days.map((day) => (
          <div
            className={`calendar-day ${day === today() ? "calendar-today" : ""} ${day.slice(0, 7) !== anchor.slice(0, 7) && view === "month" ? "calendar-adjacent" : ""}`}
            key={day}
          >
            <button
              className="calendar-date"
              aria-label={dateLabel(day, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              aria-current={day === today() ? "date" : undefined}
              disabled={manager}
              aria-pressed={
                day >= (start < end ? start : end) && day <= (start < end ? end : start)
              }
              onPointerDown={(e) => {
                {
                  drag.current = e.pointerType === "mouse" ? day : null;
                  setStart(day);
                  setEnd(day);
                }
              }}
              onPointerEnter={() => {
                if (drag.current) setEnd(day);
              }}
              onClick={(e) => {
                if (e.detail === 0) {
                  setStart(day);
                  setEnd(day);
                }
              }}
              onDoubleClick={open}
            >
              <span>{Number(day.slice(8))}</span>
            </button>
            {(view === "week" ? ["AM", "PM"] : ["FULL"]).map((slot) => (
              <div key={slot}>
                {view === "week" &&
                  (manager ? (
                    <strong>{labels[slot]}</strong>
                  ) : (
                    <button
                      aria-label={`Configure ${labels[slot]} on ${day}`}
                      onClick={() => {
                        setEditIndex(null);
                        setEditing([
                          {
                            date: day,
                            category: "" as Category,
                            duration: slot as Duration,
                            explanation: "",
                          },
                        ]);
                        setBulk("");
                        setDuration(slot as Duration);
                        setReason("");
                        setError("");
                        dialog.current?.showModal();
                      }}
                    >
                      {labels[slot]}
                    </button>
                  ))}
                {entries
                  .filter(
                    (e) =>
                      e.date === day &&
                      (view === "month" || e.duration === "FULL" || e.duration === slot),
                  )
                  .map((e, i) => (
                    <Link
                      className={`calendar-entry status-${e.cancelled_at ? "CANCELLED" : e.decision}`}
                      key={`${e.id}-${i}`}
                      href={`/${manager ? "manager" : "employee"}/requests/${e.id}/`}
                    >
                      {manager ? e.employee_username + " " : ""}
                      {labels[e.category]} {labels[e.duration]}:{" "}
                      {labels[e.cancelled_at ? "CANCELLED" : e.decision]} (request:{" "}
                      {labels[e.status]})
                    </Link>
                  ))}
                {draft
                  .filter(
                    (e) =>
                      e.date === day &&
                      (view === "month" || e.duration === "FULL" || e.duration === slot),
                  )
                  .map((e, i) => (
                    <button
                      className="calendar-draft"
                      key={i}
                      onClick={() => {
                        setEditIndex(draft.indexOf(e));
                        setEditing([{ ...e }]);
                        setBulk(e.category);
                        setDuration(e.duration);
                        setReason(e.explanation);
                        setError("");
                        dialog.current?.showModal();
                      }}
                    >
                      Edit draft: {labels[e.category]} {labels[e.duration]}
                    </button>
                  ))}
              </div>
            ))}
          </div>
        ))}
      </div>
      {!entries.length && !loading && <p>No saved leave in this period.</p>}
      {!manager && (
        <article className="panel">
          <h2>Review complete draft</h2>
          {["LOCAL", "SICK", "ABSENCE", "OTHER"].map((c) => (
            <p key={c}>
              {labels[c]}:{" "}
              {draft
                .filter((d) => d.category === c)
                .reduce((n, d) => n + (d.duration === "FULL" ? 2 : 1), 0) / 2}{" "}
              days
            </p>
          ))}
          <button
            disabled={busy}
            onClick={() => {
              if (window.confirm("Remove drafts in the selected date range?"))
                setDraft(
                  draft.filter(
                    (d) =>
                      d.date < (start < end ? start : end) || d.date > (start < end ? end : start),
                  ),
                );
            }}
          >
            Remove selected range
          </button>
          <p>
            {new Set(draft.map((d) => d.date)).size} dates · {draft.length} entries ·{" "}
            {draft.reduce((n, d) => n + (d.duration === "FULL" ? 2 : 1), 0) / 2} days ·{" "}
            {group(draft).length} underlying requests
          </p>
          <p>
            Different categories, reasons and non-consecutive periods generate separate requests.
            Nothing is saved until Submit Request is confirmed.
          </p>
          {draft.map((d, i) => (
            <div key={i}>
              <p>
                {d.date} {labels[d.category]} {labels[d.duration]} — {d.explanation}
              </p>
              <button disabled={busy} onClick={() => setDraft(draft.filter((_, j) => i !== j))}>
                Remove {d.date} {labels[d.duration]}
              </button>
            </div>
          ))}
          <button
            disabled={busy || !draft.length}
            onClick={() => {
              if (window.confirm("Clear all unsaved assignments?")) setDraft([]);
            }}
          >
            Clear draft
          </button>
        </article>
      )}
      <dialog ref={review} className="assignment-dialog" aria-labelledby="review-title">
        <h2 id="review-title">Confirm complete leave draft</h2>
        {error && <p role="alert">{error}</p>}
        {group(draft).map((g, i) => (
          <article className="panel" key={i}>
            <h3>
              Request {i + 1}: {labels[g[0].category]}
            </h3>
            <p>{g[0].explanation || "No reason"}</p>
            {g.map((d) => (
              <p key={d.date}>
                {d.date}: {labels[d.duration]}
              </p>
            ))}
          </article>
        ))}
        {["LOCAL", "SICK", "ABSENCE", "OTHER"].map((c) => (
          <p key={c}>
            {labels[c]}:{" "}
            {draft
              .filter((d) => d.category === c)
              .reduce((n, d) => n + (d.duration === "FULL" ? 2 : 1), 0) / 2}{" "}
            days
          </p>
        ))}
        <p>Total: {draft.reduce((n, d) => n + (d.duration === "FULL" ? 2 : 1), 0) / 2} days</p>
        <button disabled={busy} onClick={() => review.current?.close()}>
          Return to editing
        </button>
        <button disabled={busy || !draft.length} onClick={submit}>
          Confirm submission
        </button>
      </dialog>
      <dialog
        ref={dialog}
        className="assignment-dialog assignment-compact"
        aria-labelledby="assignment-title"
        aria-describedby="assignment-dates"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            assign();
          }}
        >
          <h2 id="assignment-title">
            {editIndex === null ? "Assign leave" : "Edit assigned leave"}
          </h2>
          <p id="assignment-dates">{selectedSummary(editing.map((d) => d.date))}</p>
          {error && <p role="alert">{error}</p>}
          <label htmlFor="assignment-category">Leave category</label>
          <select
            id="assignment-category"
            required
            value={bulk}
            onChange={(e) => setBulk(e.target.value)}
          >
            <option value="">Choose category</option>
            {["LOCAL", "SICK", "ABSENCE", "OTHER"].map((c) => (
              <option key={c} value={c}>
                {labels[c]}
              </option>
            ))}
          </select>
          <label htmlFor="assignment-duration">Duration</label>
          <select
            id="assignment-duration"
            value={duration}
            onChange={(e) => setDuration(e.target.value as Duration)}
          >
            {["FULL", "AM", "PM"].map((d) => (
              <option key={d} value={d}>
                {labels[d]}
              </option>
            ))}
          </select>
          <label htmlFor="assignment-reason">
            Reason {["OTHER", "ABSENCE"].includes(bulk) ? "(required)" : "(optional)"}
          </label>
          <textarea
            id="assignment-reason"
            rows={3}
            maxLength={500}
            required={["OTHER", "ABSENCE"].includes(bulk)}
            aria-describedby="assignment-counter"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <p id="assignment-counter" className="assignment-counter">
            {reason.length}/500 characters
          </p>
          <p aria-live="polite" className="assignment-total">
            Requested leave: {editing.length * (duration === "FULL" ? 1 : 0.5)}{" "}
            {editing.length * (duration === "FULL" ? 1 : 0.5) <= 1 ? "day" : "days"}
          </p>
          <div className="assignment-actions">
            {editIndex !== null && (
              <button type="button" className="assignment-unassign" onClick={unassign}>
                Unassign
              </button>
            )}
            <div className="assignment-confirm-actions">
              <button type="button" onClick={() => dialog.current?.close()}>
                Cancel
              </button>
              <button type="submit" className="auth-button">
                {editIndex === null ? "Assign" : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </section>
  );
}
