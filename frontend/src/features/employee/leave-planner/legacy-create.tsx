"use client";
import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Leave, Category, Duration, labels, today, range, leaveApi } from "@/lib/leave";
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
