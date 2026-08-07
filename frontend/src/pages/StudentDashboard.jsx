import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import TopBar from "../components/TopBar";
import ChatPanel from "../components/ChatPanel";

export default function StudentDashboard() {
  const { user, updateProfile } = useAuth();
  const [lessons, setLessons] = useState([]);
  const [instructorPhone, setInstructorPhone] = useState("");
  const [banner, setBanner] = useState("");

  async function loadLessons() {
    try {
      const res = await api.get("/myLessons", { params: { phone: user.phone } });
      setLessons(res.data.lessons || []);
    } catch {
      // ignore
    }
  }

  async function loadInstructor() {
    // Find an instructor to chat with (first instructor in the roster context).
    try {
      const res = await api.get("/students"); // used just to confirm API up
      void res;
    } catch {
      // ignore
    }
    // The seeded instructor phone; overridable via env on the frontend.
    setInstructorPhone(import.meta.env.VITE_INSTRUCTOR_PHONE || "+10000000000");
  }

  useEffect(() => {
    loadLessons();
    loadInstructor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function markDone(lessonId) {
    await api.post("/markLessonDone", { phone: user.phone, lessonId });
    setBanner("Lesson marked as done.");
    loadLessons();
  }

  return (
    <div>
      <TopBar title="Student Dashboard" subtitle="Classroom" />
      <div className="container">
        {banner && (
          <div
            className="card"
            style={{
              padding: "10px 14px",
              marginBottom: 16,
              borderLeft: "3px solid var(--ok)",
              fontSize: 14,
            }}
          >
            {banner}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Lessons lessons={lessons} onDone={markDone} />
            <ProfileEditor
              user={user}
              onSaved={(patch) => {
                updateProfile(patch);
                setBanner("Profile updated.");
              }}
            />
          </div>

          <div>
            <ChatPanel
              me={user.phone}
              other={instructorPhone}
              otherLabel="Instructor"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Lessons({ lessons, onDone }) {
  const done = lessons.filter((l) => l.done).length;
  return (
    <div className="card" style={{ padding: 24 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
        }}
      >
        <div>
          <div className="eyebrow">Coursework</div>
          <h3 style={{ margin: 0 }}>My lessons</h3>
        </div>
        <span className="muted" style={{ fontSize: 13 }}>
          {done}/{lessons.length} done
        </span>
      </div>

      {lessons.length === 0 ? (
        <p className="muted" style={{ marginTop: 12 }}>
          No lessons assigned yet.
        </p>
      ) : (
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
          {lessons.map((l) => (
            <div
              key={l.id}
              style={{
                border: "1px solid var(--line)",
                borderRadius: 8,
                padding: "12px 14px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                background: l.done ? "#f6faf7" : "var(--paper-2)",
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>
                  {l.title}{" "}
                  <span
                    className={l.done ? "badge badge-done" : "badge badge-todo"}
                  >
                    {l.done ? "Done" : "To do"}
                  </span>
                </div>
                {l.description && (
                  <div className="muted" style={{ fontSize: 13 }}>
                    {l.description}
                  </div>
                )}
              </div>
              {!l.done && (
                <button className="btn-accent btn-sm" onClick={() => onDone(l.id)}>
                  Mark done
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileEditor({ user, onSaved }) {
  const [name, setName] = useState(user.name || "");
  const [email, setEmail] = useState(user.email || "");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function save() {
    setErr("");
    setLoading(true);
    try {
      await api.put("/editProfile", { phone: user.phone, name, email });
      onSaved({ name, email });
    } catch (e) {
      setErr(e.response?.data?.error || "Could not update profile");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card" style={{ padding: 24 }}>
      <div className="eyebrow">Account</div>
      <h3 style={{ marginTop: 0 }}>Edit profile</h3>
      <div className="field">
        <label>Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label>Email</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="field">
        <label>Phone</label>
        <input value={user.phone} disabled />
      </div>
      <button className="btn-primary" disabled={loading} onClick={save}>
        {loading ? "Saving…" : "Save changes"}
      </button>
      {err && <p className="error-text">{err}</p>}
    </div>
  );
}
