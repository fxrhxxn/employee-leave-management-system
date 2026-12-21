"use client";
import Link from "next/link";
export default function WorkspaceNavigation({
  root,
  manager,
  menuOpen,
  setMenuOpen,
  signOut,
  busy,
}: {
  root: string;
  manager: boolean;
  menuOpen: boolean;
  setMenuOpen: (value: boolean) => void;
  signOut: () => void;
  busy: boolean;
}) {
  return (
    <aside className="workspace-sidebar">
      <button
        className="mobile-menu-toggle"
        aria-expanded={menuOpen}
        aria-controls="workspace-navigation"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        Workspace menu
      </button>
      <nav
        id="workspace-navigation"
        className={menuOpen ? "navigation-open" : ""}
        aria-label="Workspace"
      >
        <Link href={root + "/"}>Overview</Link>
        <Link href={root + "/requests/"}> {manager ? "Pending requests" : "My requests"}</Link>
        {manager ? (
          <Link href={root + "/requests/?status=processed"}>Review history</Link>
        ) : (
          <Link href={root + "/requests/new/"}>Request leave</Link>
        )}
        <div className="sidebar-signout">
          <button onClick={signOut} disabled={busy}>
            Sign out
          </button>
        </div>
      </nav>
    </aside>
  );
}
