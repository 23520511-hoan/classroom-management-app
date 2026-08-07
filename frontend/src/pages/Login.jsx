import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState("phone"); // phone | email | password
  const [phone, setPhone] = useState(
    localStorage.getItem("phoneNumber") || ""
  );
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState("request"); // request | verify
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  function reset() {
    setErr("");
    setMsg("");
  }

  async function requestPhoneCode() {
    reset();
    setLoading(true);
    try {
      await api.post("/createAccessCode", { phoneNumber: phone });
      setStage("verify");
      setMsg("Code sent. Check your phone (or the server console in mock mode).");
    } catch (e) {
      setErr(e.response?.data?.error || "Could not send code");
    } finally {
      setLoading(false);
    }
  }

  async function verifyPhoneCode() {
    reset();
    setLoading(true);
    try {
      const res = await api.post("/validateAccessCode", {
        phoneNumber: phone,
        accessCode: code,
      });
      login({ token: res.data.token, profile: res.data.profile });
      navigate(res.data.userType === "instructor" ? "/instructor" : "/student");
    } catch (e) {
      setErr(e.response?.data?.error || "Invalid code");
    } finally {
      setLoading(false);
    }
  }

  async function requestEmailCode() {
    reset();
    setLoading(true);
    try {
      await api.post("/loginEmail", { email });
      setStage("verify");
      setMsg("Code emailed. Check your inbox (or the server console in mock mode).");
    } catch (e) {
      setErr(e.response?.data?.error || "Could not send code");
    } finally {
      setLoading(false);
    }
  }

  async function verifyEmailCode() {
    reset();
    setLoading(true);
    try {
      const res = await api.post("/validateEmailCode", {
        email,
        accessCode: code,
      });
      login({ token: res.data.token, profile: res.data.profile });
      navigate(res.data.userType === "instructor" ? "/instructor" : "/student");
    } catch (e) {
      setErr(e.response?.data?.error || "Invalid code");
    } finally {
      setLoading(false);
    }
  }

  async function loginWithPassword() {
    reset();
    setLoading(true);
    try {
      const res = await api.post("/loginPassword", { username, password });
      login({ token: res.data.token, profile: res.data.profile });
      navigate(res.data.userType === "instructor" ? "/instructor" : "/student");
    } catch (e) {
      setErr(e.response?.data?.error || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  function switchMode(next) {
    setMode(next);
    setStage("request");
    reset();
    setCode("");
  }

  return (
    <div
      style={{
        minHeight: "100%",
        display: "grid",
        gridTemplateColumns: "1.1fr 1fr",
      }}
    >
      {/* Left: brand panel */}
      <div
        style={{
          background: "var(--ink)",
          color: "var(--paper)",
          padding: "56px 48px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div className="eyebrow" style={{ color: "var(--amber)" }}>
          Classroom Studio
        </div>
        <div>
          <h1
            style={{
              color: "var(--paper)",
              fontSize: 46,
              lineHeight: 1.05,
              maxWidth: 460,
            }}
          >
            Teach, assign, and talk — all in one room.
          </h1>
          <p style={{ maxWidth: 420, color: "#c9c7bf", fontSize: 16 }}>
            A live classroom workspace for instructors and students. Sign in
            with a one-time code and pick up right where the class left off.
          </p>
        </div>
        <p className="muted" style={{ color: "#8b8d84", fontSize: 13 }}>
          Instructor demo: use the seeded phone number from the backend console.
        </p>
      </div>

      {/* Right: auth form */}
      <div
        style={{
          display: "grid",
          placeItems: "center",
          padding: 32,
        }}
      >
        <div style={{ width: "100%", maxWidth: 380 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
            <button
              className={mode === "phone" ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
              onClick={() => switchMode("phone")}
            >
              Phone
            </button>
            <button
              className={mode === "email" ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
              onClick={() => switchMode("email")}
            >
              Email code
            </button>
            <button
              className={mode === "password" ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
              onClick={() => switchMode("password")}
            >
              Password
            </button>
          </div>

          <h2 style={{ fontSize: 26 }}>Sign in</h2>

          {mode === "phone" && stage === "request" && (
            <>
              <div className="field">
                <label>Phone number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 010 1234"
                />
              </div>
              <button
                className="btn-accent"
                style={{ width: "100%" }}
                disabled={loading || !phone}
                onClick={requestPhoneCode}
              >
                {loading ? "Sending…" : "Send code"}
              </button>
            </>
          )}

          {mode === "phone" && stage === "verify" && (
            <>
              <div className="field">
                <label>6-digit code</label>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="••••••"
                  maxLength={6}
                />
              </div>
              <button
                className="btn-accent"
                style={{ width: "100%" }}
                disabled={loading || code.length < 6}
                onClick={verifyPhoneCode}
              >
                {loading ? "Verifying…" : "Verify & continue"}
              </button>
            </>
          )}

          {mode === "email" && stage === "request" && (
            <>
              <div className="field">
                <label>Email address</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <button
                className="btn-accent"
                style={{ width: "100%" }}
                disabled={loading || !email}
                onClick={requestEmailCode}
              >
                {loading ? "Sending…" : "Email me a code"}
              </button>
            </>
          )}

          {mode === "email" && stage === "verify" && (
            <>
              <div className="field">
                <label>6-digit code</label>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="••••••"
                  maxLength={6}
                />
              </div>
              <button
                className="btn-accent"
                style={{ width: "100%" }}
                disabled={loading || code.length < 6}
                onClick={verifyEmailCode}
              >
                {loading ? "Verifying…" : "Verify & continue"}
              </button>
            </>
          )}

          {mode === "password" && (
            <>
              <div className="field">
                <label>Username</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="your username"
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
              <button
                className="btn-accent"
                style={{ width: "100%" }}
                disabled={loading || !username || !password}
                onClick={loginWithPassword}
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </>
          )}

          {msg && <p className="ok-text">{msg}</p>}
          {err && <p className="error-text">{err}</p>}

          {stage === "verify" && (
            <button
              className="btn-ghost btn-sm"
              style={{ marginTop: 12 }}
              onClick={() => {
                setStage("request");
                reset();
              }}
            >
              ← Use a different {mode === "phone" ? "number" : "email"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
