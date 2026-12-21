"use client";
import { useEffect, useState } from "react";
import { labels } from "@/lib/leave";
import { read } from "@/features/leave/api/read-information";
type Stats = {
  period: string;
  request_counts: Record<string, number>;
  approved_days: string;
  team_members?: number;
};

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
