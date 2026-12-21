"use client";
import { useRequestDetail } from "./use-request-detail";
import Link from "next/link";
import { labels } from "@/lib/leave";
import { Availability } from "@/features/manager/team-availability/team-availability";
import { CancelRequest } from "@/features/employee/leave-cancellation/cancel-request";
import Summary from "../request-summary/request-summary";
import Status from "../request-summary/status";
export default function Detail({ id, manager }: { id: string; manager: boolean }) {
  const {
    heading,
    item,
    error,
    version,
    busy,
    success,
    choices,
    editable,
    valid,
    submit,
    setItem,
    setSuccess,
    setError,
    setVersion,
    setChoices,
  } = useRequestDetail({ id, manager });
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
