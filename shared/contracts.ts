export type UserRole = "admin" | "employee";
export type TaskStatus = "todo" | "in_progress" | "done";
export type User = { id: string; name: string; email: string; role: UserRole };
export type Task = {
  _id: string;
  title: string;
  description: string;
  status: TaskStatus;
  dueDate?: string;
};
export type Plan = {
  _id: string;
  title: string;
  description: string;
  tasks: Array<{ title: string; description: string; dayOffset: number }>;
};
export type Assignment = {
  _id: string;
  employee?: User;
  plan?: { _id?: string; title: string; description: string };
  tasks: Task[];
  status: string;
};
export type Doc = {
  _id: string;
  title: string;
  originalName: string;
  size: number;
  uploadedBy?: { name: string };
  documentType?: "resource" | "employee_submission";
  reviewStatus?: "pending" | "approved" | "needs_changes";
};
export type Page = "home" | "journey" | "documents" | "assistant";
