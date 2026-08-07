import express from "express";
import { db } from "../config/firebase.js";
import { sendEmailAccessCode } from "../services/emailService.js";
import {
  generateAccessCode,
  phoneToId,
  hashPassword,
  verifyPassword,
  signToken,
} from "../services/helpers.js";

const router = express.Router();

/** Find a user document by email. Returns { id, data } or null. */
async function findUserByEmail(email) {
  const snap = await db.collection("users").get();
  let found = null;
  snap.forEach((doc) => {
    const d = doc.data();
    if (d.email && d.email.toLowerCase() === email.toLowerCase()) {
      found = { id: doc.id, data: d };
    }
  });
  return found;
}

/** Find a user by setup token. */
async function findUserBySetupToken(token) {
  const snap = await db.collection("users").get();
  let found = null;
  snap.forEach((doc) => {
    const d = doc.data();
    if (d.setupToken && d.setupToken === token) {
      found = { id: doc.id, data: d };
    }
  });
  return found;
}

/**
 * POST /setupAccount
 * Body: { token, username, password }
 * Completes account setup from the emailed link. Stores a hashed password.
 */
router.post("/setupAccount", async (req, res) => {
  try {
    const { token, username, password } = req.body;
    if (!token || !username || !password) {
      return res
        .status(400)
        .json({ error: "token, username and password are required" });
    }
    const user = await findUserBySetupToken(token);
    if (!user) {
      return res.status(404).json({ error: "Invalid or expired setup link" });
    }
    await db.collection("users").doc(user.id).update({
      username,
      password: hashPassword(password),
      accountReady: true,
      setupToken: "",
    });
    return res.json({ success: true, message: "Account is ready" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to set up account" });
  }
});

/**
 * POST /loginPassword
 * Body: { username, password }
 * Student username/password login (after account setup).
 */
router.post("/loginPassword", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res
        .status(400)
        .json({ error: "username and password are required" });
    }
    const snap = await db.collection("users").get();
    let user = null;
    snap.forEach((doc) => {
      const d = doc.data();
      if (d.username && d.username === username) user = { id: doc.id, data: d };
    });
    if (!user || !verifyPassword(password, user.data.password)) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = signToken({ phone: user.data.phone, role: user.data.role });
    return res.json({
      success: true,
      userType: user.data.role,
      token,
      profile: {
        phone: user.data.phone,
        name: user.data.name,
        email: user.data.email,
        role: user.data.role,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to log in" });
  }
});

/**
 * POST /loginEmail
 * Body: { email }
 * Returns a 6-digit access code (also emailed) and stores it on the user.
 */
router.post("/loginEmail", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "email is required" });

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: "No account with that email" });
    }
    const code = generateAccessCode();
    await db.collection("users").doc(user.id).update({ accessCode: code });
    await sendEmailAccessCode(email, code);
    return res.json({ success: true, message: "Access code emailed" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to send email code" });
  }
});

/**
 * POST /validateEmailCode
 * Body: { email, accessCode }
 * Clears the code on success and returns a JWT + role.
 */
router.post("/validateEmailCode", async (req, res) => {
  try {
    const { email, accessCode } = req.body;
    if (!email || !accessCode) {
      return res
        .status(400)
        .json({ error: "email and accessCode are required" });
    }
    const user = await findUserByEmail(email);
    if (!user) return res.status(404).json({ error: "User not found" });
    if (!user.data.accessCode || user.data.accessCode !== accessCode) {
      return res.status(401).json({ error: "Invalid access code" });
    }
    await db.collection("users").doc(user.id).update({ accessCode: "" });
    const token = signToken({ phone: user.data.phone, role: user.data.role });
    return res.json({
      success: true,
      userType: user.data.role,
      token,
      profile: {
        phone: user.data.phone,
        name: user.data.name,
        email: user.data.email,
        role: user.data.role,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to validate code" });
  }
});

/**
 * GET /myLessons?phone=xxx
 */
router.get("/myLessons", async (req, res) => {
  try {
    const { phone } = req.query;
    if (!phone) return res.status(400).json({ error: "phone is required" });
    const id = phoneToId(phone);
    const snap = await db.collection("users").doc(id).get();
    if (!snap.exists) return res.status(404).json({ error: "Student not found" });
    const d = snap.data();
    return res.json({ lessons: Array.isArray(d.lessons) ? d.lessons : [] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch lessons" });
  }
});

/**
 * POST /markLessonDone
 * Body: { phone, lessonId }
 */
router.post("/markLessonDone", async (req, res) => {
  try {
    const { phone, lessonId } = req.body;
    if (!phone || !lessonId) {
      return res.status(400).json({ error: "phone and lessonId are required" });
    }
    const id = phoneToId(phone);
    const ref = db.collection("users").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: "Student not found" });
    const d = snap.data();
    const lessons = (Array.isArray(d.lessons) ? d.lessons : []).map((l) =>
      l.id === lessonId ? { ...l, done: true } : l
    );
    await ref.update({ lessons });
    return res.json({ success: true, lessons });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to mark lesson done" });
  }
});

/**
 * PUT /editProfile
 * Body: { phone, name, email }
 */
router.put("/editProfile", async (req, res) => {
  try {
    const { phone, name, email } = req.body;
    if (!phone) return res.status(400).json({ error: "phone is required" });
    const id = phoneToId(phone);
    const ref = db.collection("users").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: "Student not found" });
    const update = {};
    if (name !== undefined) update.name = name;
    if (email !== undefined) update.email = email;
    await ref.update(update);
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to edit profile" });
  }
});

export default router;
