"use client";
import { useEffect, useState, useRef, FormEvent } from "react";
import { Dashboard, Availability, CancelRequest } from "./leave-enhancements";
import ManagerRequestTable from "./manager-request-table";
import TeamFilters from "./team-filters";
import LeaveCalendar from "./leave-calendar";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { User, ApiError } from "@/lib/auth";
import {
  Leave,
  Page,
  Category,
  Duration,
  Review,
  labels,
  today,
  range,
  pagination,
  leaveApi,
} from "@/lib/leave";
function Status({ value }: { value: string }) {
  return <span className={`status status-${value}`}>{labels[value]}</span>;
}
function Summary({ item }: { item: Leave }) {
  return (
    <>
      <h2>
        Request #{item.id} · {labels[item.category]}
      </h2>
      <p>
        {item.employee_username} · {item.start_date || "No dates"} — {item.end_date}
      </p>
      <p>
        {item.total_days} days requested · {item.approved_days} days approved
      </p>
      <Status value={item.status} />
    </>
  );
}
export default function Workspace({
  user,
  signOut,
  busy,
}: {
  user: User;
  signOut: () => void;
  busy: boolean;
}) {
  const path = usePathname(),
    manager = user.role === "MANAGER",
    root = manager ? "/manager" : "/employee";
  const id = path.match(/requests\/(\d+)/)?.[1];
  const landing = path.replace(/\/$/, "") === root;
  const creating = path.includes("/new");
  const [calendar, setCalendar] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="workspace">
      <header>
        <strong>ELMS</strong>
        <span>
          {user.username} · {manager ? "Manager" : "Employee"}
        </span>
      </header>
      <div className="workspace-grid">
        <aside className="workspace-sidebar">
          <button
            className="mobile-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="workspace-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            Workspace menu
          </button>
          <nav
            id="workspace-navigation"
            className={menuOpen ? "navigation-open" : ""}
            aria-label="Workspace"
          >
            <Link href={root + "/"}>Overview</Link>
            <Link href={root + "/requests/"}> {manager ? "Pending requests" : "My requests"}</Link>
            {manager ? (
              <Link href={root + "/requests/?status=processed"}>Review history</Link>
            ) : (
              <Link href={root + "/requests/new/"}>Request leave</Link>
            )}
            <div className="sidebar-signout">
              <button onClick={signOut} disabled={busy}>
                Sign out
              </button>
            </div>
          </nav>
        </aside>
        <section className="workspace-content">
          {manager && !id && !landing && (
            <div className="requests-heading">
              {!calendar && <h1>Team requests</h1>}
              <div className="requests-view-switch" role="group" aria-label="Request view">
                <button aria-pressed={!calendar} onClick={() => setCalendar(false)}>
                  Table
                </button>
                <button aria-pressed={calendar} onClick={() => setCalendar(true)}>
                  Calendar
                </button>
              </div>
            </div>
          )}
          {landing ? (
            <Dashboard manager={manager} />
          ) : creating ? (
            <LeaveCalendar />
          ) : id ? (
            <Detail key={id} id={id} manager={manager} />
          ) : (
            <>
              <div hidden={manager && calendar}>
                <Listing manager={manager} />
              </div>
              {manager && (
                <div hidden={!calendar}>
                  <LeaveCalendar manager />
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
function Listing({ manager }: { manager: boolean }) {
  const base = `/api/${manager ? "manager" : "employee"}/leave-requests/`;
  const [filter, setFilter] = useState(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("status") === "processed"
      ? "processed"
      : "pending",
  );
  const [employee, setEmployee] = useState(""),
    [category, setCategory] = useState("");
  const [link, setLink] = useState(""),
    [data, setData] = useState<Page | null>(null),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    leaveApi<Page>(
      link ||
        base +
          (manager
            ? `?status=${filter}${employee ? "&employee=" + employee : ""}${category ? "&category=" + category : ""}`
            : ""),
    )
      .then((v) => {
        if (active) setData(v);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [base, manager, filter, link, retry, employee, category]);
  function change(value: string) {
    setData(null);
    setError("");
    setLink("");
    setFilter(value);
  }
  function page(value: string) {
    try {
      setLink(pagination(value, base, manager ? filter : undefined, { employee, category }));
      setData(null);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <>{!manager && <h1>My requests</h1>}</>
      <div className={manager ? "request-filters" : ""}>
        {manager && (
          <TeamFilters
            employee={employee}
            category={category}
            onChange={(e, c) => {
              setEmployee(e);
              setCategory(c);
              setData(null);
              setLink("");
              setError("");
            }}
          />
        )}
        {manager ? (
          <label>
            Status
            <select value={filter} onChange={(e) => change(e.target.value)}>
              <option value="pending">Pending</option>
              <option value="processed">Processed</option>
              <option value="all">All requests</option>
            </select>
          </label>
        ) : (
          <Link className="auth-button" href="/employee/requests/new/">
            Request leave
          </Link>
        )}
        {manager && (
          <button
            onClick={() => {
              setEmployee("");
              setCategory("");
              change("pending");
            }}
          >
            Reset filters
          </button>
        )}
      </div>
      {error ? (
        <div role="alert">
          {error}
          <button
            onClick={() => {
              setError("");
              setRetry(retry + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : !data ? (
        <p role="status">Loading requests...</p>
      ) : (
        <>
          <p role="status">
            {data.count} matching requests; {data.results.length} on this page
          </p>
          {!manager && !data.results.length && <p className="panel">No requests in this view.</p>}
          {manager ? (
            <ManagerRequestTable requests={data.results} />
          ) : (
            data.results.map((item) => (
              <article className="panel" key={item.id}>
                <Summary item={item} />
                <p>
                  Submitted{" "}
                  {new Date(item.submitted_at).toLocaleString("en-GB", {
                    timeZone: "Indian/Mauritius",
                  })}
                </p>
                <Link href={`/${manager ? "manager" : "employee"}/requests/${item.id}/`}>
                  View request #{item.id}
                </Link>
              </article>
            ))
          )}
          <div className="requests-pagination">
            <button disabled={!data.previous} onClick={() => page(data.previous!)}>
              Previous
            </button>
            <button disabled={!data.next} onClick={() => page(data.next!)}>
              Next
            </button>
          </div>
        </>
      )}
    </>
  );
}
export function LegacyCreate() {
  const router = useRouter();
  const [category, setCategory] = useState<Category>("LOCAL"),
    [start, setStart] = useState(today),
    [end, setEnd] = useState(today),
    [durations, setDurations] = useState<Record<string, Duration>>({}),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const dates = range(start, end),
    total = dates.reduce((n, d) => n + (durations[d] && durations[d] !== "FULL" ? 0.5 : 1), 0);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const earliest = new Date(today() + "T00:00:00Z");
    if (category === "SICK" || category === "ABSENCE")
      earliest.setUTCDate(earliest.getUTCDate() - 30);
    if (!dates.length || start < earliest.toISOString().slice(0, 10)) {
      setError("Choose 1–90 consecutive dates within the permitted retrospective window.");
      return;
    }
    if (["OTHER", "ABSENCE"].includes(category) && !reason.trim()) {
      setError("A reason is required for Other and Absence.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const saved = await leaveApi<Leave>("/api/employee/leave-requests/", {
        category,
        explanation: reason,
        dates: dates.map((date) => ({ date, duration: durations[date] || "FULL" })),
      });
      router.push(`/employee/requests/${saved.id}/?saved=1`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Request leave</h1>
      <p>
        Calendar dates include weekends and public holidays. Sick and Absence may start up to 30
        days ago.
      </p>
      <form className="panel" onSubmit={submit} aria-busy={busy}>
        <fieldset disabled={busy}>
          <label>
            Leave category
            <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
              {["LOCAL", "SICK", "ABSENCE", "OTHER"].map((c) => (
                <option key={c} value={c}>
                  {labels[c]}
                </option>
              ))}
            </select>
          </label>
          <div className="actions">
            <label>
              Start date
              <input
                type="date"
                required
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label>
              End date
              <input type="date" required value={end} onChange={(e) => setEnd(e.target.value)} />
            </label>
          </div>
          {!dates.length && <p role="alert">Select a valid range of 1–90 days.</p>}
          {dates.map((d) => (
            <label key={d}>
              {d}
              <select
                value={durations[d] || "FULL"}
                onChange={(e) => setDurations({ ...durations, [d]: e.target.value as Duration })}
              >
                {["FULL", "AM", "PM"].map((v) => (
                  <option key={v} value={v}>
                    {labels[v]}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Reason
            <textarea
              maxLength={500}
              required={["OTHER", "ABSENCE"].includes(category)}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <p>{reason.length}/500 characters</p>
          <p aria-live="polite">{total.toFixed(1)} days requested</p>
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button className="auth-button" disabled={!dates.length || busy}>
              {busy ? "Submitting..." : "Submit request"}
            </button>
            <Link href="/employee/requests/">Cancel</Link>
          </div>
        </fieldset>
      </form>
    </>
  );
}
function Detail({ id, manager }: { id: string; manager: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const base = `/api/${manager ? "manager" : "employee"}/leave-requests/${id}/`;
  const [item, setItem] = useState<Leave | null>(null),
    [error, setError] = useState(""),
    [version, setVersion] = useState(0),
    [busy, setBusy] = useState(false),
    [success, setSuccess] = useState(""),
    [choices, setChoices] = useState<
      Record<number, { decision: "APPROVED" | "REJECTED" | ""; comment: string }>
    >({});
  useEffect(() => {
    let active = true;
    leaveApi<Leave>(base)
      .then((v) => {
        if (active) setItem(v);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [base, version]);
  const editable =
    manager &&
    item?.status === "PENDING" &&
    item.dates.length > 0 &&
    item.dates.every((d) => d.decision === "PENDING");
  const valid = item?.dates.every(
    (d) =>
      choices[d.id]?.decision &&
      (choices[d.id].decision !== "REJECTED" || choices[d.id].comment.trim()),
  );
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (
      !valid ||
      busy ||
      !window.confirm("Save all date decisions? This review cannot be edited afterwards.")
    )
      return;
    setBusy(true);
    setError("");
    try {
      await leaveApi<Leave>(base + "review/", {
        decisions: item!.dates.map((d) => ({ id: d.id, ...choices[d.id] })),
      } as Review);
      setItem(await leaveApi<Leave>(base));
      setChoices({});
      setSuccess("Review saved. The persisted outcome is shown below.");
    } catch (e) {
      setError((e as Error).message);
      if (e instanceof ApiError && e.status === 409) {
        setItem(null);
        setChoices({});
        setVersion(version + 1);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Link href={manager ? "/manager/requests/" : "/employee/requests/"}>Back to requests</Link>
      <h1 ref={heading} tabIndex={-1}>
        Request details
      </h1>
      {typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("saved") === "1" && (
          <p role="status" className="notice">
            Leave request submitted successfully.
          </p>
        )}
      {success && <p role="status">{success}</p>}
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            onClick={() => {
              setError("");
              setVersion(version + 1);
            }}
          >
            Reload latest
          </button>
        </p>
      )}
      {!item ? (
        <p role="status">Loading request...</p>
      ) : (
        <>
          <article className="panel">
            <Summary item={item} />
            <h2>Employee reason</h2>
            <p className="preserve">{item.explanation || "No reason provided."}</p>
            {item.cancelled_at && (
              <p>
                Cancelled {item.cancelled_at}: {item.cancellation_reason}
              </p>
            )}
          </article>
          {!manager &&
            item.status === "PENDING" &&
            item.dates.length > 0 &&
            item.dates.every((d) => d.decision === "PENDING") && (
              <CancelRequest
                item={item}
                onSaved={(saved, message) => {
                  setItem(saved);
                  setSuccess(message);
                  requestAnimationFrame(() => heading.current?.focus());
                }}
              />
            )}
          {editable && <Availability id={item.id} />}
          <form onSubmit={submit} aria-busy={busy}>
            <fieldset disabled={busy}>
              {editable && (
                <div className="actions">
                  <button
                    type="button"
                    onClick={() =>
                      setChoices(
                        Object.fromEntries(
                          item.dates.map((d) => [
                            d.id,
                            {
                              decision: "APPROVED" as const,
                              comment: choices[d.id]?.comment || "",
                            },
                          ]),
                        ),
                      )
                    }
                  >
                    Approve all
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setChoices(
                        Object.fromEntries(
                          item.dates.map((d) => [
                            d.id,
                            {
                              decision: "REJECTED" as const,
                              comment: choices[d.id]?.comment || "",
                            },
                          ]),
                        ),
                      )
                    }
                  >
                    Reject all
                  </button>
                  <p>
                    Shortcuts change draft decisions only. Explain each rejection before saving.
                  </p>
                </div>
              )}
              {item.dates.map((d) => (
                <article className="panel" key={d.id}>
                  <h2>
                    {d.date} · {labels[d.duration]}
                  </h2>
                  <Status value={d.decision} />
                  {editable ? (
                    <>
                      <label>
                        Decision for {d.date}
                        <select
                          className={`decision-${choices[d.id]?.decision || "PENDING"}`}
                          value={choices[d.id]?.decision || ""}
                          onChange={(e) =>
                            setChoices({
                              ...choices,
                              [d.id]: {
                                comment: choices[d.id]?.comment || "",
                                decision: e.target.value as "APPROVED" | "REJECTED" | "",
                              },
                            })
                          }
                        >
                          <option value="">Choose a decision</option>
                          <option value="APPROVED">Approve</option>
                          <option value="REJECTED">Reject</option>
                        </select>
                      </label>
                      <label>
                        {choices[d.id]?.decision === "REJECTED"
                          ? "Rejection reason (required)"
                          : "Comment (optional)"}
                        <textarea
                          maxLength={500}
                          value={choices[d.id]?.comment || ""}
                          onChange={(e) =>
                            setChoices({
                              ...choices,
                              [d.id]: {
                                decision: choices[d.id]?.decision || "",
                                comment: e.target.value,
                              },
                            })
                          }
                        />
                      </label>
                    </>
                  ) : (
                    <>
                      <p className="preserve">{d.comment}</p>
                      {d.reviewer && (
                        <p>
                          Reviewer #{d.reviewer} · {d.decided_at}
                        </p>
                      )}
                    </>
                  )}
                </article>
              ))}
              {!editable && <p className="notice">This request is read-only.</p>}
              {editable && (
                <div className="panel">
                  <p>Choose a decision for every date and explain every rejection before saving.</p>
                  <p aria-live="polite">
                    {item.dates.filter((d) => !choices[d.id]?.decision).length} undecided ·{" "}
                    {item.dates.reduce(
                      (n, d) =>
                        n +
                        (choices[d.id]?.decision === "APPROVED"
                          ? d.duration === "FULL"
                            ? 1
                            : 0.5
                          : 0),
                      0,
                    )}{" "}
                    days approved ·{" "}
                    {item.dates.reduce(
                      (n, d) =>
                        n +
                        (choices[d.id]?.decision === "REJECTED"
                          ? d.duration === "FULL"
                            ? 1
                            : 0.5
                          : 0),
                      0,
                    )}{" "}
                    days rejected
                  </p>
                  <button className="auth-button" disabled={!valid || busy}>
                    {busy ? "Saving..." : "Confirm and save review"}
                  </button>
                </div>
              )}
            </fieldset>
          </form>
        </>
      )}
    </>
  );
}
