import crypto from "crypto";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret";

/** Generate a 6-digit numeric access code as a string (e.g. "042731"). */
export function generateAccessCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Firestore document ids can't contain characters like "+". We normalize a
 * phone number into a safe id by stripping everything except digits.
 */
export function phoneToId(phone) {
  return String(phone).replace(/[^\d]/g, "");
}

/** Hash a password with a random salt using scrypt. Returns "salt:hash". */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

/** Verify a plaintext password against a stored "salt:hash" string. */
export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const test = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(test));
}

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}
