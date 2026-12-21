"use client";
import { useEffect, useState } from "react";
import { labels } from "@/lib/leave";
import { read } from "@/features/leave/api/read-information";
type Available = { date: string; duration: string; username: string };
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
