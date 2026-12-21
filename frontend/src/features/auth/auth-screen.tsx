"use client";

import { FormEvent, useEffect, useState } from "react";
import { ApiError, currentUser, homeFor, login, logout, User } from "@/lib/auth";

import Workspace from "@/features/workspace/workspace";
type Screen = "login" | "home" | User["role"];

export default function AuthScreen({ screen }: { screen: Screen }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    let active = true;
    let generation = 0;
    async function restore() {
      const attempt = ++generation;
      setRestoring(true);
      setError("");
      try {
        const { user: restored } = await currentUser();
        if (!active || attempt !== generation) return;
        if (screen !== restored.role) {
          setUser(null);
          setReady(false);
          window.location.replace(homeFor(restored));
          return;
        }
        setUser(restored);
        setReady(true);
      } catch (cause) {
        if (!active || attempt !== generation) return;
        if (cause instanceof ApiError && cause.status === 401) {
          setUser(null);
          setReady(false);
          if (screen !== "login") {
            window.location.replace("/login/");
            return;
          }
          setReady(true);
        } else {
          setError(cause instanceof Error ? cause.message : "Unable to restore your session.");
        }
      } finally {
        if (active && attempt === generation) setRestoring(false);
      }
    }
    void restore();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void restore();
      else {
        ++generation;
        setRestoring(false);
      }
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void restore();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [screen]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { user: authenticated } = await login(username.trim(), password);
      setPassword("");
      window.location.replace(homeFor(authenticated));
    } catch (cause) {
      setPassword("");
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await logout();
      setUser(null);
      window.location.replace("/login/");
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        setUser(null);
        window.location.replace("/login/");
        return;
      }
      setError(cause instanceof Error ? cause.message : "Unable to sign out. Try again.");
      setBusy(false);
    }
  }

  if (ready && user)
    return (
      <>
        <p role="alert">{error}</p>
        <Workspace
          key={`${user.id}:${user.role}`}
          user={user}
          signOut={signOut}
          busy={busy || restoring}
        />
      </>
    );
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900 sm:py-20">
      <div className="mx-auto max-w-lg">
        <p className="mb-2 text-sm font-bold tracking-widest text-emerald-800">ELMS</p>
        <p className="mb-8 text-sm text-slate-600">Employee Leave Management System</p>
        <section
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          aria-busy={busy || restoring}
        >
          {!ready && !error && <p role="status">Checking your session...</p>}
          {error && (
            <p
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}
          {!ready && error && (
            <button className="auth-button" onClick={() => window.location.reload()}>
              Try again
            </button>
          )}
          {ready && screen === "login" && !user && (
            <>
              <h1 className="mb-2 text-2xl font-semibold">Sign in</h1>
              <p className="mb-6 text-sm text-slate-600">
                Use your assigned account to access your workspace.
              </p>
              <form onSubmit={submit} className="space-y-5">
                <div>
                  <label htmlFor="username" className="mb-2 block text-sm font-medium">
                    Username
                  </label>
                  <input
                    id="username"
                    name="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    maxLength={150}
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    disabled={busy}
                    className="auth-input"
                  />
                </div>
                <div>
                  <label htmlFor="password" className="mb-2 block text-sm font-medium">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={busy}
                    className="auth-input"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy || !username.trim() || !password}
                  className="auth-button w-full"
                >
                  {busy ? "Signing in..." : "Sign in"}
                </button>
              </form>
            </>
          )}
          {ready && user && (
            <>
              <nav
                aria-label="Workspace"
                className="mb-6 flex flex-wrap items-center justify-between gap-4"
              >
                <a
                  href={homeFor(user)}
                  aria-current="page"
                  className="rounded text-sm font-semibold text-emerald-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  {user.role === "EMPLOYEE" ? "Employee" : "Manager"} home
                </a>
                <button onClick={signOut} disabled={busy} className="auth-button">
                  {busy ? "Signing out..." : "Sign out"}
                </button>
              </nav>
              <h1 className="mb-2 text-2xl font-semibold">
                {user.role === "EMPLOYEE" ? "Employee workspace" : "Manager workspace"}
              </h1>
              <p className="mb-5 break-words text-slate-600">Signed in as {user.username}.</p>
              <p className="text-sm leading-6 text-slate-600">
                {user.role === "EMPLOYEE"
                  ? "Your leave requests and decisions will be available here when the leave workflow is ready."
                  : "Your team's leave requests will be available here when the review workflow is ready."}
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
