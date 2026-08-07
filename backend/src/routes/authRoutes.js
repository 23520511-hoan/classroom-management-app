import express from "express";
import { db } from "../config/firebase.js";
import { sendAccessCodeSms } from "../services/smsService.js";
import {
  generateAccessCode,
  phoneToId,
  signToken,
} from "../services/helpers.js";

const router = express.Router();

/**
 * POST /createAccessCode
 * Body: { phoneNumber }
 * Generates a 6-digit code, stores it on the user doc (creating a student-less
 * placeholder if the number is new), and sends it via SMS.
 */
router.post("/createAccessCode", async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ error: "phoneNumber is required" });
    }

    const id = phoneToId(phoneNumber);
    const code = generateAccessCode();
    const ref = db.collection("users").doc(id);
    const snap = await ref.get();

    if (snap.exists) {
      await ref.update({ accessCode: code });
    } else {
      // Unknown number -> create as a student placeholder by default.
      await ref.set({
        phone: phoneNumber,
        name: "",
        email: "",
        role: "student",
        accessCode: code,
        createdAt: Date.now(),
      });
    }

    await sendAccessCodeSms(phoneNumber, code);
    return res.json({ success: true, message: "Access code sent" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to create access code" });
  }
});

/**
 * POST /validateAccessCode
 * Body: { phoneNumber, accessCode }
 * On match: clears the code, returns the user's role + a JWT.
 */
router.post("/validateAccessCode", async (req, res) => {
  try {
    const { phoneNumber, accessCode } = req.body;
    if (!phoneNumber || !accessCode) {
      return res
        .status(400)
        .json({ error: "phoneNumber and accessCode are required" });
    }

    const id = phoneToId(phoneNumber);
    const ref = db.collection("users").doc(id);
    const snap = await ref.get();

    if (!snap.exists) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = snap.data();
    if (!user.accessCode || user.accessCode !== accessCode) {
      return res.status(401).json({ error: "Invalid access code" });
    }

    await ref.update({ accessCode: "" });

    const token = signToken({ phone: user.phone, role: user.role });
    return res.json({
      success: true,
      userType: user.role,
      token,
      profile: {
        phone: user.phone,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to validate access code" });
  }
});

export default router;
