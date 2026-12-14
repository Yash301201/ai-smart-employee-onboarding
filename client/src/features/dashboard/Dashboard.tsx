import type { Assignment, Task, User } from "../../app/types";
import { Empty } from "../../components/Empty";
import { Stat } from "../../components/Stat";
import { TaskStatus } from "../tasks/TaskStatus";

type DashboardTask = Task & { assignmentId: string; planName: string };
export function Dashboard({
  user,
  assignments,
  tasks,
  completed,
  progress,
  onNavigate,
}: {
  user: User;
  assignments: Assignment[];
  tasks: DashboardTask[];
  completed: number;
  progress: number;
  onNavigate: (page: "home" | "journey" | "documents" | "assistant") => void;
}) {
  return (
    <>
      <section className="heading">
        <div>
          <label>
            {user.role === "admin" ? "TEAM OVERVIEW" : "YOUR FIRST DAYS"}
          </label>
          <h1>
            {user.role === "admin" ? "Welcome back, " : "Welcome in, "}
            {user.name.split(" ")[0]} <span>✦</span>
          </h1>
          <p>
            {user.role === "admin"
              ? "Here’s how your team is settling in."
              : "Everything you need to feel at home starts here."}
          </p>
        </div>
        <button
          className="primary"
          onClick={() =>
            onNavigate(user.role === "admin" ? "journey" : "assistant")
          }
        >
          {user.role === "admin" ? "+ Create a plan" : "✳ Ask your assistant"}
        </button>
      </section>
      <section className="hero">
        <div>
          <label>A GREAT START IS A TEAM EFFORT</label>
          <h2>
            {user.role === "admin"
              ? "Make every first day feel like a warm welcome."
              : "Your next chapter starts here."}
          </h2>
          <p>
            {user.role === "admin"
              ? "Give every teammate a clear path, useful resources, and room to grow."
              : "Your onboarding tasks, people, and resources are gathered in one calm place."}
          </p>
          <button onClick={() => onNavigate("journey")}>
            {user.role === "admin" ? "Manage onboarding" : "View my journey"} →
          </button>
        </div>
        <div className="hero-plant">
          ✿<span>✳</span>
        </div>
      </section>
      <section className="stats">
        <Stat
          name={user.role === "admin" ? "Active journeys" : "Your tasks"}
          value={user.role === "admin" ? assignments.length : tasks.length}
          icon="▤"
        />
        <Stat name="Tasks completed" value={completed} icon="✓" />
        <Stat name="Overall progress" value={progress + "%"} icon="↗" />
      </section>
      <section className="home-grid">
        <article className="panel">
          <div className="panel-title">
            <div>
              <label>
                {user.role === "admin" ? "TEAM MOMENTUM" : "UP NEXT"}
              </label>
              <h3>
                {user.role === "admin"
                  ? "Onboarding activity"
                  : "Your next steps"}
              </h3>
            </div>
            <button className="link" onClick={() => onNavigate("journey")}>
              View all →
            </button>
          </div>
          {tasks
            .filter((t) => t.status !== "done")
            .slice(0, 5)
            .map((t) => (
              <div className="task-line" key={t._id}>
                <span>○</span>
                <div>
                  <b>{t.title}</b>
                  <small>{t.planName}</small>
                </div>
                <TaskStatus status={t.status} />
              </div>
            ))}
          {!tasks.length && (
            <Empty
              title={
                user.role === "admin"
                  ? "Your first plan starts here"
                  : "Your journey is being prepared"
              }
              text={
                user.role === "admin"
                  ? "Create an onboarding plan and assign it to a teammate."
                  : "Your administrator will assign a plan to your account."
              }
            />
          )}
        </article>
        <article className="panel progress">
          <label>YOUR JOURNEY</label>
          <h3>Progress so far</h3>
          <div
            className="ring"
            style={{
              background: "conic-gradient(#557b5a " + progress + "%,#edf0e9 0)",
            }}
          >
            <div>
              <b>{progress}%</b>
              <small>complete</small>
            </div>
          </div>
          <p>
            {completed} of {tasks.length} steps completed
          </p>
          <button className="outline" onClick={() => onNavigate("journey")}>
            See onboarding →
          </button>
        </article>
      </section>
    </>
  );
}

