import twilio from "twilio";
import dotenv from "dotenv";

dotenv.config();

const MOCK = process.env.MOCK_MODE === "true";

let client = null;
if (!MOCK && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
}

/**
 * Send an SMS with the access code. In mock mode we just log to console so the
 * developer can read the code and continue testing without a paid Twilio plan.
 */
export async function sendAccessCodeSms(phoneNumber, code) {
  const message = `Your Classroom access code is: ${code}`;

  if (MOCK || !client) {
    console.log("📱 [MOCK SMS] to " + phoneNumber + " -> " + message);
    return { mocked: true };
  }

  const result = await client.messages.create({
    body: message,
    from: process.env.TWILIO_FROM_NUMBER,
    to: phoneNumber,
  });
  return { sid: result.sid };
}
