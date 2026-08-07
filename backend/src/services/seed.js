import { db } from "../config/firebase.js";
import { phoneToId } from "./helpers.js";

/**
 * Seed a default instructor so you can log in immediately after starting the
 * app. The phone number can be overridden via SEED_INSTRUCTOR_PHONE.
 */
export async function seedInstructor() {
  const phone = process.env.SEED_INSTRUCTOR_PHONE || "+10000000000";
  const id = phoneToId(phone);
  const ref = db.collection("users").doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    await ref.set({
      phone,
      name: "Default Instructor",
      email: "instructor@classroom.app",
      role: "instructor",
      accessCode: "",
      createdAt: Date.now(),
    });
    console.log(`👤 Seeded default instructor with phone ${phone}`);
  }
}
