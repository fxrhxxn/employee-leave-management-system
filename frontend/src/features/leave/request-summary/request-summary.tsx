"use client";
import { Leave, labels } from "@/lib/leave";
import Status from "./status";
export default function Summary({ item }: { item: Leave }) {
  return (
    <>
      <h2>
        Request #{item.id} · {labels[item.category]}
      </h2>
      <p>
        {item.employee_username} · {item.start_date || "No dates"} — {item.end_date}
      </p>
      <p>
        {item.total_days} days requested · {item.approved_days} days approved
      </p>
      <Status value={item.status} />
    </>
  );
}
