"use client";
import { useRef, useState } from "react";
import { ApiError } from "@/lib/auth";
import { Leave, leaveApi } from "@/lib/leave";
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
