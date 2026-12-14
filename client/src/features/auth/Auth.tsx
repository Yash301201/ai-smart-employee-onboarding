import { FormEvent, useEffect, useRef, useState } from "react";
import { api } from "../../lib/api";
import type { User } from "../../app/types";

type DemoAccount = {
  role: "admin" | "employee";
  label: string;
  email: string;
  password: string;
};

export function Auth({ onDone }: { onDone: (u: User, t: string) => void }) {
  const [register, setRegister] = useState(false);
  const [role, setRole] = useState<"employee" | "admin">("employee");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const loginForm = useRef<HTMLFormElement>(null);

  useEffect(() => {
    api<{ enabled: boolean; accounts: DemoAccount[] }>("/auth/demo-accounts")
      .then((result) => setDemoAccounts(result.enabled ? result.accounts : []))
      .catch(() => setDemoAccounts([]));
  }, []);

  function fillCredentials(account: DemoAccount) {
    const form = loginForm.current;
    if (!form) return;
    (form.elements.namedItem("email") as HTMLInputElement).value =
      account.email;
    (form.elements.namedItem("password") as HTMLInputElement).value =
      account.password;
  }

  async function signInDemo(account: DemoAccount) {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ user: User; accessToken: string }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email: account.email,
            password: account.password,
          }),
        },
      );
      onDone(result.user, result.accessToken);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const fields = new FormData(form);
    const body = register
      ? {
          name: fields.get("name"),
          email: fields.get("email"),
          password: fields.get("password"),
          role,
          adminSetupKey: fields.get("adminSetupKey"),
        }
      : { email: fields.get("email"), password: fields.get("password") };
    try {
      const result = await api<{ user: User; accessToken: string }>(
        "/auth/" + (register ? "register" : "login"),
        { method: "POST", body: JSON.stringify(body) },
      );
      onDone(result.user, result.accessToken);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <section className="auth-art">
        <div className="logo light">
          <b>S</b>
          <span>
            sprout<small>PEOPLE & ONBOARDING</small>
          </span>
        </div>
        <div className="art-message">
          <label>GOOD PEOPLE. GREAT BEGINNINGS.</label>
          <h1>Make room for a wonderful first day.</h1>
          <p>
            A thoughtful onboarding experience starts with knowing where to
            turn.
          </p>
        </div>
        <div className="art-flower">✿</div>
        <small className="art-foot">
          A calmer way to welcome new teammates
        </small>
      </section>
      <section className="auth-form">
        <div className="form-box">
          <label>{register ? "YOUR NEW BEGINNING" : "WELCOME BACK"}</label>
          <h2>{register ? "Join your team." : "Sign in to Sprout."}</h2>
          <p>
            {register
              ? "Create your account to start your onboarding journey."
              : "Your onboarding space is ready when you are."}
          </p>
          {!register && demoAccounts.length > 0 && (
            <section className="demo-access" aria-label="Recruiter demo logins">
              <div className="demo-heading">
                <strong>Recruiter preview</strong>
                <span>DEMO ACCESS</span>
              </div>
              <p>Choose a role to explore. Demo activity is shared.</p>
              <div className="demo-grid">
                {demoAccounts.map((account) => (
                  <article className="demo-card" key={account.role}>
                    <div className="demo-role">
                      <span>{account.role === "admin" ? "✦" : "✿"}</span>
                      <b>{account.label}</b>
                    </div>
                    <div className="demo-credential">
                      <small>EMAIL</small>
                      <code>{account.email}</code>
                    </div>
                    <div className="demo-credential">
                      <small>PASSWORD</small>
                      <code>{account.password}</code>
                    </div>
                    <div className="demo-actions">
                      <button
                        type="button"
                        className="demo-fill"
                        onClick={() => fillCredentials(account)}
                      >
                        Fill login
                      </button>
                      <button
                        type="button"
                        className="demo-enter"
                        disabled={busy}
                        onClick={() => void signInDemo(account)}
                      >
                        Explore →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
          <form ref={!register ? loginForm : undefined} onSubmit={submit}>
            {register && (
              <>
                <label>
                  Your name
                  <input
                    name="name"
                    placeholder="Jordan Lee"
                    required
                    minLength={2}
                  />
                </label>
                <label>
                  I’m joining as
                  <select
                    value={role}
                    onChange={(event) =>
                      setRole(event.target.value as "admin" | "employee")
                    }
                  >
                    <option value="employee">Employee</option>
                    <option value="admin">Administrator (initial setup)</option>
                  </select>
                </label>
                {role === "admin" && (
                  <label>
                    Admin setup key
                    <input
                      type="password"
                      name="adminSetupKey"
                      required
                      placeholder="From server/.env"
                    />
                  </label>
                )}
              </>
            )}
            <label>
              Work email
              <input
                name="email"
                type="email"
                placeholder="you@company.com"
                required
              />
            </label>
            <label>
              Password
              <span className="password-control">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  minLength={register ? 8 : 1}
                  placeholder={
                    register ? "At least 8 characters" : "Your password"
                  }
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
            </label>
            {error && <div className="form-error">{error}</div>}
            <button className="primary" disabled={busy}>
              {busy ? "Please wait…" : register ? "Create account" : "Sign in"}{" "}
              <span>→</span>
            </button>
          </form>
          <div className="switch">
            {register ? "Already have an account?" : "New to your workspace?"}{" "}
            <button
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
            >
              {register ? "Sign in" : "Create an account"}
            </button>
          </div>
          <small className="secure">
            🔒 Your workspace is private and secure
          </small>
        </div>
      </section>
    </div>
  );
}
