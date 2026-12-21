"use client";
import { useEffect, useState } from "react";
import { labels } from "@/lib/leave";
export default function TeamFilters({
  employee,
  category,
  onChange,
}: {
  employee: string;
  category: string;
  onChange: (employee: string, category: string) => void;
}) {
  const [team, setTeam] = useState<{ id: number; username: string }[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/manager/employees/", { cache: "no-store", credentials: "same-origin" })
      .then(async (r) => {
        if (!r.ok) throw new Error("Unable to load team filters.");
        const data = await r.json();
        if (
          !Array.isArray(data.employees) ||
          !data.employees.every(
            (v: { id: unknown; username: unknown }) =>
              Number.isSafeInteger(v.id) && Number(v.id) > 0 && typeof v.username === "string",
          )
        )
          throw new Error("Unexpected team response.");
        if (active) setTeam(data.employees);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="actions">
      {error && <p role="alert">{error}</p>}
      <label>
        Employee
        <select value={employee} onChange={(e) => onChange(e.target.value, category)}>
          <option value="">All team members</option>
          {team.map((e) => (
            <option key={e.id} value={e.id}>
              {e.username}
            </option>
          ))}
        </select>
      </label>
      <label>
        Category
        <select value={category} onChange={(e) => onChange(employee, e.target.value)}>
          <option value="">All categories</option>
          {["LOCAL", "SICK", "ABSENCE", "OTHER"].map((c) => (
            <option key={c} value={c}>
              {labels[c]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
