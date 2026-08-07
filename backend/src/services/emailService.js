import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const MOCK = process.env.MOCK_MODE === "true";

let transporter = null;
if (!MOCK && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

async function send(to, subject, html) {
  if (MOCK || !transporter) {
    console.log("📧 [MOCK EMAIL] to " + to + " | " + subject);
    console.log("   " + html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
    return { mocked: true };
  }
  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
  });
  return { messageId: info.messageId };
}

/**
 * Sent when an instructor adds a new student. Contains a link to the secure
 * account-setup page where the student picks a username + password.
 */
export async function sendStudentSetupEmail(to, name, setupLink) {
  const subject = "Set up your Classroom account";
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6">
      <h2>Welcome to Classroom, ${name}!</h2>
      <p>An instructor has added you as a student. Click the button below to set
         up your account credentials (username and password).</p>
      <p>
        <a href="${setupLink}"
           style="background:#4f46e5;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">
          Set up my account
        </a>
      </p>
      <p>Or copy this link into your browser:<br>${setupLink}</p>
    </div>`;
  return send(to, subject, html);
}

/**
 * Sent for the student email-login flow: a 6-digit access code.
 */
export async function sendEmailAccessCode(to, code) {
  const subject = "Your Classroom login code";
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6">
      <h2>Your login code</h2>
      <p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p>
      <p>Enter this code in the app to log in. It expires after use.</p>
    </div>`;
  return send(to, subject, html);
}
