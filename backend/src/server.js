import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import { Server } from "socket.io";

import { db } from "./config/firebase.js";
import { seedInstructor } from "./services/seed.js";
import { phoneToId } from "./services/helpers.js";

import authRoutes from "./routes/authRoutes.js";
import instructorRoutes from "./routes/instructorRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import chatRoutes, { conversationId } from "./routes/chatRoutes.js";

dotenv.config();

const app = express();
const server = http.createServer(app);
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: CLIENT_URL.split(",") }));
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "Classroom Management API" });
});

// Mount all route groups at the root so paths match the spec exactly
// (e.g. POST /createAccessCode, GET /students, GET /myLessons).
app.use("/", authRoutes);
app.use("/", instructorRoutes);
app.use("/", studentRoutes);
app.use("/", chatRoutes);

// ---------------- Socket.io real-time chat ----------------
const io = new Server(server, {
  cors: { origin: CLIENT_URL.split(","), methods: ["GET", "POST"] },
});

io.on("connection", (socket) => {
  console.log("🔌 socket connected:", socket.id);

  // A client joins the room for their conversation with another user.
  socket.on("joinRoom", ({ me, other }) => {
    if (!me || !other) return;
    const room = conversationId(me, other);
    socket.join(room);
  });

  // A client sends a message. We persist it in Firebase then broadcast it.
  socket.on("sendMessage", async ({ from, to, text }) => {
    if (!from || !to || !text) return;
    const room = conversationId(from, to);
    const message = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      from,
      to,
      text,
      timestamp: Date.now(),
    };

    try {
      const ref = db.collection("chats").doc(room);
      const snap = await ref.get();
      const messages = snap.exists ? snap.data().messages || [] : [];
      messages.push(message);
      await ref.set({ messages, participants: [phoneToId(from), phoneToId(to)] });
    } catch (err) {
      console.error("Failed to persist message:", err);
    }

    io.to(room).emit("newMessage", message);
  });

  socket.on("disconnect", () => {
    console.log("🔌 socket disconnected:", socket.id);
  });
});

// ---------------- Start ----------------
export async function start(port = PORT) {
  await seedInstructor();
  return new Promise((resolve) => {
    server.listen(port, () => {
      console.log(`🚀 Server running on http://localhost:${port}`);
      resolve(server);
    });
  });
}

export { app, server, io };

// Only auto-start when run directly (node src/server.js), not when imported.
const isMain =
  process.argv[1] && process.argv[1].endsWith("server.js");
if (isMain) {
  start();
}
