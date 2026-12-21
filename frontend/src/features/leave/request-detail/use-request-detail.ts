"use client";
import { useEffect, useState, useRef, FormEvent } from "react";
import { ApiError } from "@/lib/auth";
import { Leave, Review, leaveApi } from "@/lib/leave";
export function useRequestDetail({ id, manager }: { id: string; manager: boolean }) {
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
  return {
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
  };
}
