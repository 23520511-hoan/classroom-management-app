import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import TopBar from "../components/TopBar";
import ChatPanel from "../components/ChatPanel";

export default function InstructorDashboard() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [selected, setSelected] = useState(null); // student for detail/chat
  const [tab, setTab] = useState("roster"); // roster | add | assign
  const [banner, setBanner] = useState("");

  async function loadStudents() {
    try {
      const res = await api.get("/students");
      setStudents(res.data.students || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  return (
    <div>
      <TopBar title="Instructor Dashboard" subtitle="Classroom" />
      <div className="container">
        {banner && (
          <div
            className="card"
            style={{
              padding: "10px 14px",
              marginBottom: 16,
              borderLeft: "3px solid var(--amber)",
              fontSize: 14,
            }}
          >
            {banner}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          <button
            className={tab === "roster" ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
            onClick={() => setTab("roster")}
          >
            Students
          </button>
          <button
            className={tab === "add" ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
            onClick={() => setTab("add")}
          >
            Add student
          </button>
          <button
            className={tab === "assign" ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
            onClick={() => setTab("assign")}
          >
            Assign lesson
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 20 }}>
          <div>
            {tab === "roster" && (
              <Roster
                students={students}
                onSelect={setSelected}
                selected={selected}
                reload={loadStudents}
                setBanner={setBanner}
              />
            )}
            {tab === "add" && (
              <AddStudent
                onDone={() => {
                  loadStudents();
                  setTab("roster");
                }}
                setBanner={setBanner}
              />
            )}
            {tab === "assign" && (
              <AssignLesson students={students} setBanner={setBanner} />
            )}
          </div>

          <div>
            {selected ? (
              <ChatPanel
                me={user.phone}
                other={selected.phone}
                otherLabel={selected.name || selected.phone}
              />
            ) : (
              <div
                className="card"
                style={{ padding: 24, height: 460, display: "grid", placeItems: "center" }}
              >
                <p className="muted" style={{ textAlign: "center" }}>
                  Select a student from the roster to start a live chat.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Roster({ students, onSelect, selected, reload, setBanner }) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", email: "" });
  const [detail, setDetail] = useState(null);

  async function remove(phone) {
    if (!confirm("Remove this student?")) return;
    await api.delete(`/student/${encodeURIComponent(phone)}`);
    setBanner("Student removed.");
    reload();
  }

  function startEdit(s) {
    setEditing(s.phone);
    setForm({ name: s.name, email: s.email });
  }

  async function saveEdit(phone) {
    await api.put(`/editStudent/${encodeURIComponent(phone)}`, form);
    setEditing(null);
    setBanner("Student updated.");
    reload();
  }

  async function viewDetail(phone) {
    const res = await api.get(`/student/${encodeURIComponent(phone)}`);
    setDetail(res.data);
  }

  return (
    <div className="card" style={{ padding: 4 }}>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Contact</th>
            <th>Status</th>
            <th>Lessons</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {students.length === 0 && (
            <tr>
              <td colSpan={5} className="muted" style={{ padding: 24 }}>
                No students yet. Add your first student to get started.
              </td>
            </tr>
          )}
          {students.map((s) => (
            <tr
              key={s.phone}
              style={{
                background:
                  selected?.phone === s.phone ? "var(--paper)" : "transparent",
              }}
            >
              {editing === s.phone ? (
                <>
                  <td>
                    <input
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                    />
                  </td>
                  <td>
                    <input
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                    />
                  </td>
                  <td colSpan={2}></td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button
                      className="btn-accent btn-sm"
                      onClick={() => saveEdit(s.phone)}
                    >
                      Save
                    </button>{" "}
                    <button
                      className="btn-ghost btn-sm"
                      onClick={() => setEditing(null)}
                    >
                      Cancel
                    </button>
                  </td>
                </>
              ) : (
                <>
                  <td style={{ fontWeight: 600 }}>{s.name || "—"}</td>
                  <td>
                    <div>{s.email}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {s.phone}
                    </div>
                  </td>
                  <td>
                    <span
                      className={
                        s.accountReady ? "badge badge-ok" : "badge badge-wait"
                      }
                    >
                      {s.accountReady ? "Active" : "Pending"}
                    </span>
                  </td>
                  <td>{s.lessonCount}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button
                      className="btn-ghost btn-sm"
                      onClick={() => onSelect(s)}
                    >
                      Chat
                    </button>{" "}
                    <button
                      className="btn-ghost btn-sm"
                      onClick={() => viewDetail(s.phone)}
                    >
                      View
                    </button>{" "}
                    <button
                      className="btn-ghost btn-sm"
                      onClick={() => startEdit(s)}
                    >
                      Edit
                    </button>{" "}
                    <button
                      className="btn-danger btn-sm"
                      onClick={() => remove(s.phone)}
                    >
                      Delete
                    </button>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {detail && (
        <div style={{ padding: 16, borderTop: "1px solid var(--line)" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <h3 style={{ margin: 0 }}>{detail.profile.name || detail.profile.phone}</h3>
            <button className="btn-ghost btn-sm" onClick={() => setDetail(null)}>
              Close
            </button>
          </div>
          <p className="muted" style={{ fontSize: 13 }}>
            {detail.profile.email} · {detail.profile.phone}
          </p>
          <div className="eyebrow" style={{ marginTop: 8 }}>
            Assigned lessons
          </div>
          {detail.lessons.length === 0 ? (
            <p className="muted">No lessons assigned.</p>
          ) : (
            <ul style={{ paddingLeft: 18 }}>
              {detail.lessons.map((l) => (
                <li key={l.id} style={{ marginBottom: 4 }}>
                  <strong>{l.title}</strong>{" "}
                  <span
                    className={l.done ? "badge badge-done" : "badge badge-todo"}
                  >
                    {l.done ? "Done" : "To do"}
                  </span>
                  {l.description && (
                    <div className="muted" style={{ fontSize: 13 }}>
                      {l.description}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function AddStudent({ onDone, setBanner }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setErr("");
    setLoading(true);
    try {
      const res = await api.post("/addStudent", { name, phone, email });
      setBanner(
        "Student added. A setup email was sent" +
          (res.data.setupLink ? ` (link: ${res.data.setupLink})` : "") +
          "."
      );
      onDone();
    } catch (e) {
      setErr(e.response?.data?.error || "Could not add student");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card" style={{ padding: 24, maxWidth: 460 }}>
      <div className="eyebrow">New student</div>
      <h3>Add a student</h3>
      <div className="field">
        <label>Full name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label>Phone number</label>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+1 555 010 1234"
        />
      </div>
      <div className="field">
        <label>Email</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <button
        className="btn-accent"
        disabled={loading || !name || !phone || !email}
        onClick={submit}
      >
        {loading ? "Adding…" : "Add student & send setup email"}
      </button>
      {err && <p className="error-text">{err}</p>}
    </div>
  );
}

function AssignLesson({ students, setBanner }) {
  const [studentPhone, setStudentPhone] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setErr("");
    setLoading(true);
    try {
      await api.post("/assignLesson", { studentPhone, title, description });
      setBanner("Lesson assigned.");
      setTitle("");
      setDescription("");
    } catch (e) {
      setErr(e.response?.data?.error || "Could not assign lesson");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card" style={{ padding: 24, maxWidth: 460 }}>
      <div className="eyebrow">Coursework</div>
      <h3>Assign a lesson</h3>
      <div className="field">
        <label>Student</label>
        <select
          value={studentPhone}
          onChange={(e) => setStudentPhone(e.target.value)}
        >
          <option value="">Select a student…</option>
          {students.map((s) => (
            <option key={s.phone} value={s.phone}>
              {s.name || s.phone}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>Title</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="field">
        <label>Description</label>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <button
        className="btn-accent"
        disabled={loading || !studentPhone || !title}
        onClick={submit}
      >
        {loading ? "Assigning…" : "Assign lesson"}
      </button>
      {err && <p className="error-text">{err}</p>}
    </div>
  );
}
