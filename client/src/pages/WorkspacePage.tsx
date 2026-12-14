import { useCallback, useEffect, useMemo, useState } from "react";
import { api, readToken, removeToken, writeToken } from "../lib/api";
import type { Assignment, Doc, Page, Plan, Task, User } from "../app/types";
import { Stat } from "../components/Stat";
import { Empty } from "../components/Empty";
import { Auth } from "../features/auth/Auth";
import { Journey } from "../features/onboarding/Journey";
import { Documents } from "../features/documents/Documents";
import { Assistant } from "../features/assistant/Assistant";
import { Dashboard } from "../features/dashboard/Dashboard";
import { useNotice } from "../hooks/useNotice";
export default function WorkspacePage() {
  const { notice: message, showNotice: notify } = useNotice();
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(Boolean(readToken()));
  const [page, setPage] = useState<Page>("home"),
    [assignments, setAssignments] = useState<Assignment[]>([]),
    [plans, setPlans] = useState<Plan[]>([]),
    [employees, setEmployees] = useState<User[]>([]),
    [docs, setDocs] = useState<Doc[]>([]),
    [error, setError] = useState("");
  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const [a, p, d] = await Promise.all([
        api<{ assignments: Assignment[] }>("/onboarding/me"),
        api<{ plans: Plan[] }>("/onboarding/plans"),
        api<{ documents: Doc[] }>("/documents"),
      ]);
      setAssignments(a.assignments);
      setPlans(p.plans);
      setDocs(d.documents);
      if (user.role === "admin") {
        const e = await api<{ users: User[] }>("/auth/users");
        setEmployees(e.users);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [user]);
  useEffect(() => {
    if (readToken())
      api<{ user: User }>("/auth/me")
        .then((x) => setUser(x.user))
        .catch(() => removeToken())
        .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const allTasks = useMemo(
    () =>
      assignments.flatMap((a) =>
        a.tasks.map((t) => ({
          ...t,
          assignmentId: a._id,
          planName: a.plan?.title ?? "Onboarding",
        })),
      ),
    [assignments],
  );
  const completed = allTasks.filter((t) => t.status === "done").length,
    progress = allTasks.length
      ? Math.round((completed / allTasks.length) * 100)
      : 0;
  if (loading)
    return <div className="loading">Getting your workspace ready…</div>;
  if (!user)
    return (
      <Auth
        onDone={(u, t) => {
          writeToken(t);
          setUser(u);
        }}
      />
    );
  const logout = () => {
    removeToken();
    setUser(null);
    setAssignments([]);
  };
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="logo">
          <b>S</b>
          <span>
            sprout<small>PEOPLE & ONBOARDING</small>
          </span>
        </div>
        <p className="nav-caption">YOUR WORKSPACE</p>
        <nav>
          {(
            [
              ["home", "⌂", "Overview"],
              [
                "journey",
                "▤",
                user.role === "admin" ? "Onboarding plans" : "My onboarding",
              ],
              ["documents", "▧", "Documents"],
              ["assistant", "✳", "Ask Sprout AI"],
            ] as const
          ).map(([id, icon, label]) => (
            <button
              key={id}
              className={"nav " + (page === id ? "selected" : "")}
              onClick={() => setPage(id)}
            >
              <i>{icon}</i>
              {label}
              {id === "assistant" && <em>AI</em>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="side-tip">
            <span>✦</span>
            <b>Need a hand?</b>
            <p>Your onboarding assistant is here whenever you need it.</p>
            <button onClick={() => setPage("assistant")}>
              Ask a question →
            </button>
          </div>
          <small>Thoughtful beginnings grow great teams.</small>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div>
            Workspace <span>/</span>{" "}
            {page === "home"
              ? "Overview"
              : page === "journey"
                ? "Onboarding"
                : page === "documents"
                  ? "Documents"
                  : "Sprout AI"}
          </div>
          <div className="account">
            <div className="avatar">
              {user.name
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div>
              <b>{user.name}</b>
              <small>
                {user.role === "admin" ? "Administrator" : "Team member"}
              </small>
            </div>
            <button onClick={logout} title="Sign out">
              ↗
            </button>
          </div>
        </header>
        <div className="content">
          {error && (
            <div className="notice bad">
              {error}
              <button onClick={() => setError("")}>×</button>
            </div>
          )}
          {message && <div className="notice">{message}</div>}
          <Dashboard
            user={user}
            assignments={assignments}
            tasks={allTasks}
            completed={completed}
            progress={progress}
            onNavigate={setPage}
          />
          {page === "journey" && (
            <Journey
              user={user}
              assignments={assignments}
              plans={plans}
              employees={employees}
              reload={refresh}
              notify={notify}
            />
          )}
          {page === "documents" && (
            <Documents
              user={user}
              docs={docs}
              reload={refresh}
              notify={notify}
            />
          )}
          {page === "assistant" && <Assistant />}
        </div>
      </main>
    </div>
  );
}
