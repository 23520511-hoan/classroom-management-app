import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { api, API_BASE } from "../api/client";

/**
 * Real-time chat between the current user (me) and another user (other).
 * Loads history over REST, then streams live messages over Socket.io.
 */
export default function ChatPanel({ me, other, otherLabel }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!me || !other) return;

    let cancelled = false;
    // 1) Load stored history.
    api
      .get("/messages", { params: { userA: me, userB: other } })
      .then((res) => {
        if (!cancelled) setMessages(res.data.messages || []);
      })
      .catch(() => {});

    // 2) Connect socket and join the room.
    const socket = io(API_BASE, { transports: ["websocket", "polling"] });
    socketRef.current = socket;
    socket.emit("joinRoom", { me, other });
    socket.on("newMessage", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      cancelled = true;
      socket.disconnect();
    };
  }, [me, other]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function send() {
    const trimmed = text.trim();
    if (!trimmed || !socketRef.current) return;
    socketRef.current.emit("sendMessage", { from: me, to: other, text: trimmed });
    setText("");
  }

  return (
    <div
      className="card"
      style={{ display: "flex", flexDirection: "column", height: 460 }}
    >
      <div
        style={{
          padding: "12px 16px",
          borderBottom: "1px solid var(--line)",
        }}
      >
        <div className="eyebrow">Live chat</div>
        <div style={{ fontWeight: 600 }}>{otherLabel || other}</div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {messages.length === 0 && (
          <p className="muted" style={{ margin: "auto", fontSize: 14 }}>
            No messages yet. Say hello.
          </p>
        )}
        {messages.map((m) => {
          const mine = String(m.from) === String(me);
          return (
            <div
              key={m.id}
              style={{
                alignSelf: mine ? "flex-end" : "flex-start",
                maxWidth: "75%",
                background: mine ? "var(--ink)" : "var(--paper)",
                color: mine ? "var(--paper)" : "var(--ink)",
                border: mine ? "none" : "1px solid var(--line)",
                padding: "8px 12px",
                borderRadius: 12,
                borderBottomRightRadius: mine ? 2 : 12,
                borderBottomLeftRadius: mine ? 12 : 2,
                fontSize: 14,
              }}
            >
              {m.text}
              <div
                style={{
                  fontSize: 10,
                  opacity: 0.6,
                  marginTop: 4,
                  textAlign: "right",
                }}
              >
                {new Date(m.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div
        style={{
          display: "flex",
          gap: 8,
          padding: 12,
          borderTop: "1px solid var(--line)",
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Type a message"
        />
        <button className="btn-accent" onClick={send}>
          Send
        </button>
      </div>
    </div>
  );
}
