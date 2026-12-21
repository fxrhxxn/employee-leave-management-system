import { Leave, Page, Submission, Review } from "./leave.types";
export const labels: Record<string, string> = {
  LOCAL: "Local",
  SICK: "Sick",
  ABSENCE: "Absence",
  OTHER: "Other",
  FULL: "Full day",
  AM: "Morning",
  PM: "Afternoon",
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  PARTIALLY_APPROVED: "Partially approved",
  CANCELLED: "Cancelled",
};
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Indian/Mauritius",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function range(start: string, end: string): string[] {
  const a = Date.parse(start + "T00:00:00Z"),
    b = Date.parse(end + "T00:00:00Z");
  const n = (b - a) / 86400000 + 1;
  return Number.isInteger(n) && n > 0 && n <= 90
    ? Array.from({ length: n }, (_, i) => new Date(a + i * 86400000).toISOString().slice(0, 10))
    : [];
}
export function pagination(
  path: string,
  base: string,
  filter?: string,
  expected?: { employee: string; category: string },
) {
  const url = new URL(path, "http://localhost");
  if (
    !path.startsWith(base + "?") ||
    url.origin !== "http://localhost" ||
    url.pathname !== base ||
    url.hash ||
    [...url.searchParams.keys()].some(
      (k) => !["page", "status", "employee", "category"].includes(k),
    ) ||
    (filter && url.searchParams.get("status") !== filter)
  )
    throw new Error("Unexpected pagination link. Reload this list.");
  if (
    expected &&
    (["employee", "category"] as const).some((k) => (url.searchParams.get(k) || "") !== expected[k])
  )
    throw new Error("Pagination filters changed. Reload the list.");
  return url.pathname + url.search;
}
import { ApiError } from "@/lib/auth";
function details(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(details).join(" ");
  if (value && typeof value === "object")
    return Object.entries(value)
      .map(([k, v]) => `${k}: ${details(v)}`)
      .join(" ");
  return "";
}
export async function leaveApi<T>(
  path: string,
  body?: Submission | Review | { cancellation_reason: string },
): Promise<T> {
  let response: Response;
  try {
    let headers: Record<string, string> = { "Content-Type": "application/json" };
    if (body) {
      const csrf = await fetch("/api/auth/csrf/", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!csrf.ok) throw new Error();
      const token = await csrf.json();
      if (typeof token?.csrfToken !== "string" || !token.csrfToken) throw new Error();
      headers = { ...headers, "X-CSRFToken": token.csrfToken };
    }
    response = await fetch(path, {
      credentials: "same-origin",
      cache: "no-store",
      headers,
      ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError(0, "Unable to connect. Please try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) window.location.replace("/login/");
    const message =
      response.status === 400 || response.status === 409
        ? details(data?.error?.detail)
        : response.status === 403
          ? "Permission or security check failed. Refresh your session and try again."
          : response.status === 404
            ? "This request is unavailable."
            : "Unable to load your request. Please try again.";
    throw new ApiError(response.status, message);
  }
  if (!(!body && /leave-requests\/(?:\?|$)/.test(path) ? validPage(data, path) : validLeave(data)))
    throw new Error("Unexpected response from the service. Please reload.");
  return data as T;
}

const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const positive = (v: unknown) => Number.isSafeInteger(v) && Number(v) > 0;
const dateOnly = (v: unknown) =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
const timestamp = (v: unknown) =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v) && Number.isFinite(Date.parse(v));
const nullable = (v: unknown, check: (v: unknown) => boolean) => v === null || check(v);
export function validLeave(v: unknown): v is Leave {
  if (!object(v)) return false;
  return (
    positive(v.id) &&
    positive(v.employee) &&
    typeof v.employee_username === "string" &&
    ["LOCAL", "SICK", "ABSENCE", "OTHER"].includes(String(v.category)) &&
    typeof v.explanation === "string" &&
    timestamp(v.submitted_at) &&
    nullable(v.cancelled_at, timestamp) &&
    typeof v.cancellation_reason === "string" &&
    ["PENDING", "APPROVED", "REJECTED", "PARTIALLY_APPROVED", "CANCELLED"].includes(
      String(v.status),
    ) &&
    nullable(v.start_date, dateOnly) &&
    nullable(v.end_date, dateOnly) &&
    typeof v.total_days === "string" &&
    /^\d+\.\d$/.test(v.total_days) &&
    typeof v.approved_days === "string" &&
    /^\d+\.\d$/.test(v.approved_days) &&
    Array.isArray(v.dates) &&
    v.dates.every(
      (d) =>
        object(d) &&
        positive(d.id) &&
        dateOnly(d.date) &&
        ["FULL", "AM", "PM"].includes(String(d.duration)) &&
        ["PENDING", "APPROVED", "REJECTED"].includes(String(d.decision)) &&
        typeof d.comment === "string" &&
        nullable(d.reviewer, positive) &&
        nullable(d.decided_at, timestamp),
    )
  );
}
export function validPage(v: unknown, path: string): v is Page {
  if (
    !object(v) ||
    !Number.isSafeInteger(v.count) ||
    Number(v.count) < 0 ||
    !Array.isArray(v.results) ||
    !v.results.every(validLeave)
  )
    return false;
  const url = new URL(path, "http://localhost");
  try {
    for (const link of [v.next, v.previous]) {
      if (link === null) continue;
      if (typeof link !== "string") return false;
      pagination(link, url.pathname, url.searchParams.get("status") || undefined, {
        employee: url.searchParams.get("employee") || "",
        category: url.searchParams.get("category") || "",
      });
    }
    return true;
  } catch {
    return false;
  }
}
