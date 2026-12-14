import { FormEvent, useState } from "react";
import { api } from "../../lib/api";
export function Assistant() {
  const [q, setQ] = useState(""),
    [answer, setAnswer] = useState(""),
    [sources, setSources] = useState<string[]>([]),
    [busy, setBusy] = useState(false);
  async function ask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setAnswer("");
    try {
      const r = await api<{ answer: string; sources: string[] }>(
        "/assistant/ask",
        { method: "POST", body: JSON.stringify({ question: q }) },
      );
      setAnswer(r.answer);
      setSources(r.sources);
    } catch (x) {
      setAnswer((x as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="heading">
        <div>
          <label>SPROUT AI · ONBOARDING GUIDE</label>
          <h1>A helpful answer, rooted in your resources.</h1>
          <p>
            Ask about your onboarding. Answers use team documents and assigned
            tasks.
          </p>
        </div>
      </section>
      <section className="assistant">
        <aside>
          <span className="assistant-mark">✳</span>
          <label>● READY TO HELP</label>
          <h3>Your friendly onboarding guide</h3>
          <p>
            Ask about your first days, team resources, or your onboarding steps.
          </p>
          <small>For official HR decisions, contact your administrator.</small>
        </aside>
        <article className="panel chat">
          <header>
            <b className="assistant-mark small">✳</b>
            <div>
              <b>Sprout assistant</b>
              <small>Grounded in your onboarding content</small>
            </div>
            <span>● Online</span>
          </header>
          <div className="chat-messages">
            <div className="bubble">
              Hi there! I’m Sprout. Ask me anything about your onboarding, and
              I’ll look in the resources your team has shared.
            </div>
            {answer && (
              <>
                <div className="bubble you">{q}</div>
                <div className="bubble">
                  {answer}
                  {sources.length > 0 && (
                    <small className="sources">
                      Sources: {sources.join(" · ")}
                    </small>
                  )}
                </div>
              </>
            )}
          </div>
          <form onSubmit={ask}>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              minLength={3}
              maxLength={1500}
              placeholder="Ask about getting started…"
              required
            />
            <button disabled={busy}>{busy ? "…" : "↑"}</button>
          </form>
          <small className="disclaimer">
            AI can make mistakes. For official policy decisions, contact your
            administrator.
          </small>
        </article>
      </section>
    </>
  );
}
