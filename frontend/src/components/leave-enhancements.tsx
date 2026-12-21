"use client";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/auth";
import { Leave, labels, leaveApi } from "@/lib/leave";
type Stats = {
  period: string;
  request_counts: Record<string, number>;
  approved_days: string;
  team_members?: number;
};
type Available = { date: string; duration: string; username: string };
async function read(path: string) {
  const response = await fetch(path, { cache: "no-store", credentials: "same-origin" });
  if (response.status === 401) window.location.replace("/login/");
  if (!response.ok) throw new Error("Unable to load this information. Please retry.");
  return response.json();
}
export function Dashboard({ manager }: { manager: boolean }) {
  const [data, setData] = useState<Stats | null>(null),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    read("/api/" + (manager ? "manager" : "employee") + "/dashboard/")
      .then((d) => {
        if (
          d?.period !== "all_time" ||
          typeof d.approved_days !== "string" ||
          !/^\d+\.\d$/.test(d.approved_days) ||
          !["PENDING", "APPROVED", "PARTIALLY_APPROVED", "REJECTED", "CANCELLED"].every(
            (s) => Number.isSafeInteger(d.request_counts?.[s]) && d.request_counts[s] >= 0,
          ) ||
          (manager && (!Number.isSafeInteger(d.team_members) || d.team_members < 0))
        )
          throw new Error("Unexpected dashboard response.");
        if (active) setData(d);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [manager, attempt]);
  return (
    <>
      <h1>{manager ? "Team overview" : "My leave overview"}</h1>
      <p>
        All-time request counts and approved leave days. These figures are not remaining leave
        entitlements.
      </p>
      {error ? (
        <p role="alert">
          {error}
          <button
            onClick={() => {
              setError("");
              setAttempt(attempt + 1);
            }}
          >
            Retry
          </button>
        </p>
      ) : !data ? (
        <p role="status">Loading overview...</p>
      ) : (
        <div className="dashboard-stats">
          {manager && (
            <article className="panel">
              <h2>Team members</h2>
              <p>{data.team_members}</p>
            </article>
          )}
          {["PENDING", "APPROVED", "PARTIALLY_APPROVED", "REJECTED", "CANCELLED"]
            .map((s) => [s, data.request_counts[s]] as const)
            .filter(([s]) => !manager || s !== "CANCELLED")
            .map(([s, n]) => (
              <article className="panel" key={s}>
                <h2>{labels[s]} requests</h2>
                <p>{n}</p>
              </article>
            ))}
          <article className="panel">
            <h2>Total approved {manager ? "team " : ""}leave days</h2>
            <p>{data.approved_days}</p>
          </article>
        </div>
      )}
    </>
  );
}
export function Availability({ id }: { id: number }) {
  const [entries, setEntries] = useState<Available[] | null>(null),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    read("/api/manager/leave-requests/" + id + "/availability/")
      .then((d) => {
        if (
          !Array.isArray(d?.entries) ||
          !d.entries.every(
            (e: Available) =>
              e &&
              typeof e.username === "string" &&
              typeof e.date === "string" &&
              /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
              ["FULL", "AM", "PM"].includes(e.duration),
          )
        )
          throw new Error("Unexpected availability response.");
        if (active) setEntries(d.entries);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [id, attempt]);
  return (
    <aside className="panel">
      <h2>Other team members on approved leave</h2>
      <p>
        Advisory only. Approved dates matching this request, including approved portions of mixed
        requests.
      </p>
      {error ? (
        <p role="alert">
          {error}
          <button
            type="button"
            onClick={() => {
              setError("");
              setAttempt(attempt + 1);
            }}
          >
            Retry
          </button>
        </p>
      ) : entries === null ? (
        <p role="status">Loading availability...</p>
      ) : entries.length ? (
        <ul>
          {entries.map((e, i) => (
            <li key={i}>
              {e.date}: {e.username} — {labels[e.duration]}
            </li>
          ))}
        </ul>
      ) : (
        <p>No other approved team leave on these dates.</p>
      )}
    </aside>
  );
}
export function CancelRequest({
  item,
  onSaved,
}: {
  item: Leave;
  onSaved: (item: Leave, message: string) => void;
}) {
  const [conflict, setConflict] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    lock = useRef(false);
  const [reason, setReason] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function refresh() {
    try {
      const latest = await leaveApi<Leave>("/api/employee/leave-requests/" + item.id + "/");
      dialog.current?.close();
      onSaved(
        latest,
        "This request changed before cancellation. Its latest saved status is shown.",
      );
    } catch {
      setError(
        "The request changed, but its latest details could not be loaded. Retry refreshing before taking another action.",
      );
    }
  }
  async function cancel() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      if (conflict) {
        await refresh();
        return;
      }
      const saved = await leaveApi<Leave>("/api/employee/leave-requests/" + item.id + "/cancel/", {
        cancellation_reason: reason,
      });
      dialog.current?.close();
      onSaved(saved, "Request cancelled successfully.");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setConflict(true);
        await refresh();
      } else setError((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <button onClick={() => dialog.current?.showModal()}>Cancel request</button>
      <dialog
        ref={dialog}
        className="assignment-dialog assignment-compact"
        aria-labelledby="cancel-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <form
          aria-busy={busy}
          onSubmit={(e) => {
            e.preventDefault();
            void cancel();
          }}
        >
          <h2 id="cancel-title">Cancel request #{item.id}?</h2>
          <p>This releases the requested dates. The cancelled request remains in your history.</p>
          <label>
            Cancellation reason (optional)
            <textarea
              maxLength={500}
              value={reason}
              disabled={busy}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <p>{reason.length}/500 characters</p>
          {error && <p role="alert">{error}</p>}
          <div className="assignment-actions">
            <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>
              Keep request
            </button>
            <button className="auth-button" disabled={busy} type="submit">
              {busy ? "Updating..." : conflict ? "Retry refresh" : "Confirm cancellation"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
