import express from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../config/firebase.js";
import { sendStudentSetupEmail } from "../services/emailService.js";
import { phoneToId } from "../services/helpers.js";

const router = express.Router();

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

/**
 * POST /addStudent
 * Body: { name, phone, email }
 * Creates a student in Firebase and emails them a setup link.
 */
router.post("/addStudent", async (req, res) => {
  try {
    const { name, phone, email } = req.body;
    if (!name || !phone || !email) {
      return res
        .status(400)
        .json({ error: "name, phone and email are required" });
    }

    const id = phoneToId(phone);
    const ref = db.collection("users").doc(id);
    const existing = await ref.get();
    if (existing.exists && existing.data().role === "student" && existing.data().name) {
      return res.status(409).json({ error: "Student already exists" });
    }

    const setupToken = uuidv4();
    await ref.set({
      phone,
      name,
      email,
      role: "student",
      accessCode: "",
      setupToken,
      accountReady: false,
      username: "",
      password: "",
      createdAt: Date.now(),
    });

    const setupLink = `${CLIENT_URL}/setup-account?token=${setupToken}&phone=${encodeURIComponent(
      phone
    )}`;
    await sendStudentSetupEmail(email, name, setupLink);

    return res.json({ success: true, message: "Student added", setupLink });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to add student" });
  }
});

/**
 * POST /assignLesson
 * Body: { studentPhone, title, description }
 * Appends a lesson to the student's lesson list.
 */
router.post("/assignLesson", async (req, res) => {
  try {
    const { studentPhone, title, description } = req.body;
    if (!studentPhone || !title) {
      return res
        .status(400)
        .json({ error: "studentPhone and title are required" });
    }

    const id = phoneToId(studentPhone);
    const ref = db.collection("users").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return res.status(404).json({ error: "Student not found" });
    }

    const data = snap.data();
    const lessons = Array.isArray(data.lessons) ? data.lessons : [];
    const lesson = {
      id: uuidv4(),
      title,
      description: description || "",
      done: false,
      assignedAt: Date.now(),
    };
    lessons.push(lesson);
    await ref.update({ lessons });

    return res.json({ success: true, lesson });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to assign lesson" });
  }
});

/**
 * GET /students
 * Returns all students with basic info.
 */
router.get("/students", async (_req, res) => {
  try {
    const snap = await db.collection("users").get();
    const students = [];
    snap.forEach((doc) => {
      const d = doc.data();
      if (d.role === "student") {
        students.push({
          phone: d.phone,
          name: d.name,
          email: d.email,
          role: d.role,
          accountReady: !!d.accountReady,
          lessonCount: Array.isArray(d.lessons) ? d.lessons.length : 0,
        });
      }
    });
    return res.json({ students });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch students" });
  }
});

/**
 * GET /student/:phone
 * Returns a student's profile and assigned lessons.
 */
router.get("/student/:phone", async (req, res) => {
  try {
    const id = phoneToId(req.params.phone);
    const snap = await db.collection("users").doc(id).get();
    if (!snap.exists) {
      return res.status(404).json({ error: "Student not found" });
    }
    const d = snap.data();
    return res.json({
      profile: {
        phone: d.phone,
        name: d.name,
        email: d.email,
        role: d.role,
        accountReady: !!d.accountReady,
      },
      lessons: Array.isArray(d.lessons) ? d.lessons : [],
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch student" });
  }
});

/**
 * PUT /editStudent/:phone
 * Body: { name?, email? }
 */
router.put("/editStudent/:phone", async (req, res) => {
  try {
    const id = phoneToId(req.params.phone);
    const ref = db.collection("users").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return res.status(404).json({ error: "Student not found" });
    }
    const { name, email } = req.body;
    const update = {};
    if (name !== undefined) update.name = name;
    if (email !== undefined) update.email = email;
    await ref.update(update);
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to edit student" });
  }
});

/**
 * DELETE /student/:phone
 */
router.delete("/student/:phone", async (req, res) => {
  try {
    const id = phoneToId(req.params.phone);
    const ref = db.collection("users").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return res.status(404).json({ error: "Student not found" });
    }
    await ref.delete();
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to delete student" });
  }
});

export default router;
