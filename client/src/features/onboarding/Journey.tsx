import { FormEvent, useState } from "react";
import { api } from "../../lib/api";
import type { Assignment, Plan, Task, User } from "../../app/types";
import { Empty } from "../../components/Empty";
export function Journey({
  user,
  assignments,
  plans,
  employees,
  reload,
  notify,
}: {
  user: User;
  assignments: Assignment[];
  plans: Plan[];
  employees: User[];
  reload: () => Promise<void>;
  notify: (s: string) => void;
}) {
  const [show, setShow] = useState(false),
    [busy, setBusy] = useState(false);
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const lines = String(f.get("tasks"))
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    setBusy(true);
    try {
      await api("/onboarding/plans", {
        method: "POST",
        body: JSON.stringify({
          title: f.get("title"),
          description: f.get("description"),
          tasks: lines.map((title, i) => ({
            title,
            description: "",
            dayOffset: i,
          })),
        }),
      });
      setShow(false);
      notify("Onboarding plan created.");
      await reload();
    } catch (x) {
      notify((x as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function assign(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email"));
    setBusy(true);
    try {
      await api("/onboarding/plans/" + id + "/assign", {
        method: "POST",
        body: JSON.stringify({ employeeEmail: email }),
      });
      notify("Journey assigned to " + email + ".");
      await reload();
    } catch (x) {
      notify((x as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function toggle(aid: string, t: Task) {
    try {
      await api("/onboarding/assignments/" + aid + "/tasks/" + t._id, {
        method: "PATCH",
        body: JSON.stringify({ status: t.status === "done" ? "todo" : "done" }),
      });
      await reload();
    } catch (x) {
      notify((x as Error).message);
    }
  }
  return (
    <>
      <section className="heading">
        <div>
          <label>ONBOARDING</label>
          <h1>
            {user.role === "admin"
              ? "Build a thoughtful first week."
              : "Your onboarding journey"}
          </h1>
          <p>
            {user.role === "admin"
              ? "Create reusable paths and help teammates find their feet."
              : "Small steps, helpful resources, and a clear path forward."}
          </p>
        </div>
        {user.role === "admin" && (
          <button className="primary" onClick={() => setShow(!show)}>
            + New onboarding plan
          </button>
        )}
      </section>
      {show && (
        <form className="panel create-form" onSubmit={create}>
          <div className="panel-title">
            <div>
              <label>NEW TEMPLATE</label>
              <h3>Create an onboarding plan</h3>
            </div>
            <button
              type="button"
              className="close"
              onClick={() => setShow(false)}
            >
              ×
            </button>
          </div>
          <label>
            Plan name
            <input
              name="title"
              minLength={3}
              placeholder="Product team first week"
              required
            />
          </label>
          <label>
            Short description
            <textarea
              name="description"
              rows={2}
              placeholder="What should a new teammate know?"
            />
          </label>
          <label>
            Tasks <small>One step per line.</small>
            <textarea
              name="tasks"
              rows={5}
              placeholder={
                "Meet your manager\nSet up your workspace\nRead the team handbook"
              }
              required
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? "Saving…" : "Create plan"}
          </button>
        </form>
      )}
      {user.role === "admin" ? (
        <div className="cards">
          {plans.map((p) => (
            <article className="panel plan" key={p._id}>
              <span className="plan-icon">✳</span>
              <label>ONBOARDING TEMPLATE</label>
              <h3>{p.title}</h3>
              <p>
                {p.description || "A guided onboarding path for your team."}
              </p>
              <div className="plan-meta">
                {p.tasks.length} steps{" "}
                <span>
                  {assignments.filter((a) => a.plan?._id === p._id).length}{" "}
                  assigned
                </span>
              </div>
              <form onSubmit={(e) => void assign(e, p._id)}>
                <select name="email" required defaultValue="">
                  <option value="" disabled>
                    Choose a teammate
                  </option>
                  {employees.map((x) => (
                    <option key={x.id} value={x.email}>
                      {x.name} · {x.email}
                    </option>
                  ))}
                </select>
                <button
                  className="secondary"
                  disabled={!employees.length || busy}
                >
                  Assign journey
                </button>
              </form>
            </article>
          ))}
          {!plans.length && (
            <Empty
              title="Your first plan starts here"
              text="Create a set of steps and assign it to a teammate."
            />
          )}
        </div>
      ) : (
        <div className="journeys">
          {assignments.map((a) => {
            const count = a.tasks.filter((t) => t.status === "done").length,
              pct = a.tasks.length
                ? Math.round((count / a.tasks.length) * 100)
                : 0;
            return (
              <article className="panel journey" key={a._id}>
                <div className="journey-heading">
                  <span>✿</span>
                  <div>
                    <label>YOUR PATH</label>
                    <h3>{a.plan?.title || "Onboarding plan"}</h3>
                    <p>{a.plan?.description}</p>
                  </div>
                  <b>{pct}%</b>
                </div>
                <div className="bar">
                  <i style={{ width: pct + "%" }} />
                </div>
                {a.tasks.map((t) => (
                  <div
                    className={
                      "task-detail " + (t.status === "done" ? "done" : "")
                    }
                    key={t._id}
                  >
                    <button onClick={() => void toggle(a._id, t)}>
                      {t.status === "done" ? "✓" : ""}
                    </button>
                    <div>
                      <b>{t.title}</b>
                      {t.description && <p>{t.description}</p>}
                    </div>
                    <small>
                      {t.status === "done"
                        ? "Completed"
                        : t.dueDate
                          ? "Due " + new Date(t.dueDate).toLocaleDateString()
                          : "To do"}
                    </small>
                  </div>
                ))}
              </article>
            );
          })}
          {!assignments.length && (
            <Empty
              title="Your journey is being prepared"
              text="Your administrator will assign an onboarding plan to your account."
            />
          )}
        </div>
      )}
    </>
  );
}
