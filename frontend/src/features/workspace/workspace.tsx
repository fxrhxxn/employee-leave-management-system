"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import WorkspaceNavigation from "./workspace-navigation";
import { User } from "@/lib/auth";
import { Dashboard } from "@/features/dashboard/dashboard";
import LeaveCalendar from "@/features/leave/calendar/leave-calendar";
import Listing from "@/features/leave/request-list/request-list";
import Detail from "@/features/leave/request-detail/request-detail";
export default function Workspace({
  user,
  signOut,
  busy,
}: {
  user: User;
  signOut: () => void;
  busy: boolean;
}) {
  const path = usePathname(),
    manager = user.role === "MANAGER",
    root = manager ? "/manager" : "/employee";
  const id = path.match(/requests\/(\d+)/)?.[1];
  const landing = path.replace(/\/$/, "") === root;
  const creating = path.includes("/new");
  const [calendar, setCalendar] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="workspace">
      <header>
        <strong>ELMS</strong>
        <span>
          {user.username} · {manager ? "Manager" : "Employee"}
        </span>
      </header>
      <div className="workspace-grid">
        <WorkspaceNavigation
          root={root}
          manager={manager}
          menuOpen={menuOpen}
          setMenuOpen={setMenuOpen}
          signOut={signOut}
          busy={busy}
        />
        <section className="workspace-content">
          {manager && !id && !landing && (
            <div className="requests-heading">
              {!calendar && <h1>Team requests</h1>}
              <div className="requests-view-switch" role="group" aria-label="Request view">
                <button aria-pressed={!calendar} onClick={() => setCalendar(false)}>
                  Table
                </button>
                <button aria-pressed={calendar} onClick={() => setCalendar(true)}>
                  Calendar
                </button>
              </div>
            </div>
          )}
          {landing ? (
            <Dashboard manager={manager} />
          ) : creating ? (
            <LeaveCalendar />
          ) : id ? (
            <Detail key={id} id={id} manager={manager} />
          ) : (
            <>
              <div hidden={manager && calendar}>
                <Listing manager={manager} />
              </div>
              {manager && (
                <div hidden={!calendar}>
                  <LeaveCalendar manager />
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
