import { useAuth } from "../context/AuthContext";

export default function TopBar({ title, subtitle }) {
  const { user, logout } = useAuth();
  return (
    <header
      style={{
        borderBottom: "1px solid var(--line)",
        background: "var(--paper-2)",
      }}
    >
      <div
        className="container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 16,
          paddingBottom: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            aria-hidden
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: "var(--ink)",
              color: "var(--amber)",
              display: "grid",
              placeItems: "center",
              fontFamily: "Fraunces, serif",
              fontWeight: 700,
            }}
          >
            C
          </div>
          <div>
            <div className="eyebrow">{subtitle || "Classroom"}</div>
            <div style={{ fontFamily: "Fraunces, serif", fontSize: 18 }}>
              {title}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {user && (
            <span className="muted" style={{ fontSize: 14 }}>
              {user.name || user.phone}{" "}
              <span className="badge badge-wait" style={{ marginLeft: 6 }}>
                {user.role}
              </span>
            </span>
          )}
          <button className="btn-ghost btn-sm" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
