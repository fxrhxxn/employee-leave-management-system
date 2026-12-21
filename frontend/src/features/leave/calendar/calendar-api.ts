import { validLeave } from "@/lib/leave";
import { Entry } from "./calendar.types";
export async function api(path: string, body?: object) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (body) {
    const csrf = await fetch("/api/auth/csrf/", { cache: "no-store" });
    const token = await csrf.json();
    if (!csrf.ok || typeof token.csrfToken !== "string")
      throw new Error("Security check failed. Reload your session.");
    headers["X-CSRFToken"] = token.csrfToken;
  }
  const response = await fetch(path, {
    cache: "no-store",
    credentials: "same-origin",
    headers,
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
  });
  if (response.status === 401) {
    window.location.replace("/login/");
    throw new Error("Your session ended.");
  }
  if (!response.ok)
    throw new Error(
      response.status === 409
        ? "Leave overlaps existing assignments. Review your draft."
        : response.status === 400
          ? "Check categories, reasons, date limits and overlapping draft assignments."
          : "Unable to complete the request. Check your history before retrying a submission.",
    );
  const data = await response.json();
  if (body) {
    if (!Array.isArray(data?.results) || !data.results.length || !data.results.every(validLeave))
      throw new Error("Unexpected submission response. Check history before retrying.");
  } else if (
    !Array.isArray(data?.entries) ||
    !data.entries.every(
      (e: Entry) =>
        e !== null &&
        typeof e === "object" &&
        Number.isSafeInteger(e.id) &&
        e.id > 0 &&
        typeof e.employee_username === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
        ["LOCAL", "SICK", "OTHER", "ABSENCE"].includes(e.category) &&
        ["FULL", "AM", "PM"].includes(e.duration) &&
        ["PENDING", "APPROVED", "REJECTED", "PARTIALLY_APPROVED", "CANCELLED"].includes(e.status) &&
        ["PENDING", "APPROVED", "REJECTED"].includes(e.decision) &&
        (e.cancelled_at === null || typeof e.cancelled_at === "string"),
    )
  )
    throw new Error("Unexpected calendar response.");
  return data;
}
