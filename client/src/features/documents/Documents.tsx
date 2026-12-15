import { FormEvent, useState } from "react";
import { API_BASE_URL, api, readToken } from "../../lib/api";
import type { Doc, User } from "../../app/types";
import { Empty } from "../../components/Empty";
export function Documents({
  user,
  docs,
  reload,
  notify,
}: {
  user: User;
  docs: Doc[];
  reload: () => Promise<void>;
  notify: (s: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api(user.role === "admin" ? "/documents" : "/documents/mine", { method: "POST", body: f });
      form.reset();
      notify(user.role === "admin" ? "Resource added to the team library." : "Document submitted for onboarding review.");
      await reload();
    } catch (x) {
      notify((x as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function review(d: Doc, status: "approved" | "needs_changes") {
    try {
      await api(`/documents/${d._id}/review`, { method: "PATCH", body: JSON.stringify({ status }) });
      notify(`Document marked ${status === "approved" ? "approved" : "needs changes"}.`);
      await reload();
    } catch (x) { notify((x as Error).message); }
  }
  async function remove(d: Doc) {
    if (!window.confirm(`Delete “${d.title}”? This also removes the uploaded file.`)) return;
    try {
      await api(`/documents/${d._id}`, { method: "DELETE" });
      notify("Document deleted.");
      await reload();
    } catch (x) { notify((x as Error).message); }
  }
  async function replace(d: Doc, file?: File) {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    try {
      await api(`/documents/${d._id}/replace`, { method: "PUT", body: form });
      notify("File replaced and resubmitted for review.");
      await reload();
    } catch (x) { notify((x as Error).message); }
  }
  async function download(d: Doc) {
    try {
      const r = await fetch(API_BASE_URL + "/documents/" + d._id + "/download", {
        headers: { Authorization: "Bearer " + (readToken() || "") },
      });
      if (!r.ok) throw new Error("Could not download this document.");
      const url = URL.createObjectURL(await r.blob()),
        a = document.createElement("a");
      a.href = url;
      a.download = d.originalName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (x) {
      notify((x as Error).message);
    }
  }
  return (
    <>
      <section className="heading">
        <div>
          <label>{user.role === "admin" ? "RESOURCE LIBRARY & SUBMISSIONS" : "ONBOARDING DOCUMENTS"}</label>
          <h1>{user.role === "admin" ? "Documents for your team." : "Your onboarding documents."}</h1>
          <p>{user.role === "admin" ? "Share team resources and review employee paperwork." : "Upload the documents your company needs for onboarding."}</p>
        </div>
      </section>
      {user.role === "admin" ? (
        <form className="panel upload" onSubmit={upload}>
          <div>
            <label>SHARE A RESOURCE</label>
            <h3>Add a document for your team</h3>
            <p>
              Upload a .txt or .md file (up to 5 MB). The assistant can use its
              text as reference.
            </p>
          </div>
          <div>
            <input
              name="title"
              placeholder="Document title"
              required
              minLength={2}
            />
            <input name="file" type="file" accept=".txt,.md" required />
            <button className="primary" disabled={busy}>
              {busy ? "Uploading…" : "Upload document"}
            </button>
          </div>
        </form>
      ) : (
        <form className="panel upload" onSubmit={upload}>
          <div><label>PRIVATE SUBMISSION</label><h3>Submit onboarding paperwork</h3><p>Only you and your administrator can access these files. PDF, Word, image, or text; up to 10 MB.</p></div>
          <div><input name="title" placeholder="Document title (e.g. Signed offer letter)" required minLength={2} /><input name="file" type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.txt" required /><button className="primary" disabled={busy}>{busy ? "Uploading…" : "Submit document"}</button></div>
        </form>
      )}
      <div className="cards">
        {docs.map((d) => (
          <article className="panel document" key={d._id}>
            <span>▤</span>
            <label>{d.documentType === "employee_submission" ? "EMPLOYEE SUBMISSION" : "TEAM RESOURCE"}</label>
            <h3>{d.title}</h3>
            <p>
              {d.originalName} · {Math.max(1, Math.round(d.size / 1024))} KB{d.uploadedBy?.name ? ` · ${d.uploadedBy.name}` : ""}
            </p>
            {d.documentType === "employee_submission" && <p className="review-status">Status: {(d.reviewStatus ?? "pending").replace("_", " ")}</p>}
            <button className="link" onClick={() => void download(d)}>
              Download ↓
            </button>
            {user.role === "admin" && d.documentType === "employee_submission" && d.reviewStatus === "pending" && <div className="review-actions"><button onClick={() => void review(d, "approved")}>Approve</button><button onClick={() => void review(d, "needs_changes")}>Request changes</button></div>}
            {user.role === "employee" && d.documentType === "employee_submission" && d.reviewStatus !== "approved" && <div className="submission-actions"><label>Replace file<input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.txt" onChange={(e) => void replace(d, e.target.files?.[0])} /></label><button onClick={() => void remove(d)}>Delete</button></div>}
          </article>
        ))}
        {!docs.length && (
          <Empty
            title="Your resource shelf is ready"
            text={
              user.role === "admin" ? "Upload a handbook or welcome guide, or wait for employee submissions." : "Upload required onboarding paperwork here."
            }
          />
        )}
      </div>
    </>
  );
}
