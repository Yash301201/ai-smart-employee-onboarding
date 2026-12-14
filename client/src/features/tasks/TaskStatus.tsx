import type { Task } from "../../app/types";

export function TaskStatus({ status }: { status: Task["status"] }) {
  const label =
    status === "done"
      ? "Completed"
      : status === "in_progress"
        ? "In progress"
        : "To do";
  return <span className={"task-state " + status}>{label}</span>;
}
