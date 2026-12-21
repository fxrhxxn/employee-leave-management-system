"use client";
import { useEffect, useState } from "react";
import { Page, pagination, leaveApi } from "@/lib/leave";
export function useRequestList({ manager }: { manager: boolean }) {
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
  return {
    filter,
    employee,
    category,
    data,
    error,
    retry,
    setEmployee,
    setCategory,
    setData,
    setLink,
    setError,
    setRetry,
    change,
    page,
  };
}
