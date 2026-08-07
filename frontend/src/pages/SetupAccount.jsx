import { useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { api } from "../api/client";

export default function SetupAccount() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") || "";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState("");
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setErr("");
    if (password !== confirm) {
      setErr("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      setErr("Use at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      await api.post("/setupAccount", { token, username, password });
      setOk(true);
      setTimeout(() => navigate("/login"), 1500);
    } catch (e) {
      setErr(e.response?.data?.error || "Could not set up account");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="container" style={{ maxWidth: 460, paddingTop: 80 }}>
        <div className="card" style={{ padding: 28 }}>
          <h2>Invalid link</h2>
          <p className="muted">
            This setup link is missing its token. Please use the link from your
            email.
          </p>
          <Link to="/login">Go to login</Link>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ minHeight: "100%", display: "grid", placeItems: "center", padding: 24 }}
    >
      <div className="card" style={{ width: "100%", maxWidth: 420, padding: 28 }}>
        <div className="eyebrow">Welcome</div>
        <h2 style={{ fontSize: 28 }}>Set up your account</h2>
        <p className="muted" style={{ marginTop: -6 }}>
          Choose a username and password to finish creating your student
          account.
        </p>

        {ok ? (
          <p className="ok-text">
            Account ready! Redirecting you to the login page…
          </p>
        ) : (
          <>
            <div className="field">
              <label>Username</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="pick a username"
              />
            </div>
            <div className="field">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <div className="field">
              <label>Confirm password</label>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <button
              className="btn-accent"
              style={{ width: "100%" }}
              disabled={loading || !username || !password}
              onClick={submit}
            >
              {loading ? "Saving…" : "Create account"}
            </button>
            {err && <p className="error-text">{err}</p>}
          </>
        )}
      </div>
    </div>
  );
}
