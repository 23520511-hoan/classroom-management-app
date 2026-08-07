import express from "express";
import { db } from "../config/firebase.js";
import { phoneToId } from "../services/helpers.js";

const router = express.Router();

/**
 * A conversation id is built from the two participants' phone ids, sorted so
 * both sides resolve to the same room regardless of who started it.
 */
export function conversationId(a, b) {
  return [phoneToId(a), phoneToId(b)].sort().join("__");
}

/**
 * GET /messages?userA=xxx&userB=yyy
 * Returns stored message history between two users.
 */
router.get("/messages", async (req, res) => {
  try {
    const { userA, userB } = req.query;
    if (!userA || !userB) {
      return res.status(400).json({ error: "userA and userB are required" });
    }
    const convoId = conversationId(userA, userB);
    const snap = await db.collection("chats").doc(convoId).get();
    const messages = snap.exists ? snap.data().messages || [] : [];
    return res.json({ messages });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch messages" });
  }
});

export default router;
