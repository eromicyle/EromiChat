const nodemailer = require('nodemailer');

/**
 * Nodemailer v8 — single reusable transporter instance.
 * Creating a new transporter per email wastes connections and was the
 * old (v6) anti-pattern. v8 enforces this more strictly.
 *
 * Breaking changes fixed from v6:
 *  - createTransport is now called once at module load, not per-send
 *  - `secure` must be true ONLY for port 465; all other ports use STARTTLS
 *  - Address parser hardened against DoS and domain-confusion CVEs
 */

let _transporter = null;

const getTransporter = () => {
  if (_transporter) return _transporter;

  const port   = parseInt(process.env.SMTP_PORT, 10) || 587;
  const secure = port === 465; // true only for implicit TLS (port 465)

  _transporter = nodemailer.createTransport({
    host:   process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === 'production',
      minVersion: 'TLSv1.2',
    },
  });

  return _transporter;
};

// ─── Shared HTML wrapper ───────────────────────────────────────────────────
const emailWrapper = (body) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EromiChat</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0"
             style="background:#ffffff;border-radius:8px;overflow:hidden;
                    box-shadow:0 1px 3px rgba(0,0,0,0.1);">
        <tr>
          <td style="background:#4F46E5;padding:24px 32px;">
            <span style="color:#ffffff;font-size:20px;font-weight:bold;">EromiChat</span>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;">
            ${body}
          </td>
        </tr>
        <tr>
          <td style="background:#f4f4f5;padding:16px 32px;text-align:center;">
            <p style="color:#9ca3af;font-size:12px;margin:0;">
              COMSATS University Student Platform &mdash; Do not reply to this email.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

// ─── Send Verification Email ───────────────────────────────────────────────
const sendVerificationEmail = async (email, username, token) => {
  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${token}`;

  const html = emailWrapper(`
    <h2 style="color:#111827;margin:0 0 16px;">Welcome, ${username}!</h2>
    <p style="color:#4b5563;line-height:1.6;margin:0 0 24px;">
      You're almost in. Please verify your COMSATS university email by clicking the button below.
    </p>
    <a href="${verifyUrl}"
       style="display:inline-block;padding:12px 28px;background:#4F46E5;color:#ffffff;
              text-decoration:none;border-radius:6px;font-weight:bold;font-size:15px;">
      Verify Email
    </a>
    <p style="color:#9ca3af;font-size:13px;margin:24px 0 0;">
      This link expires in <strong>24 hours</strong>.
      If you did not register for EromiChat, you can safely ignore this email.
    </p>
  `);

  const text = `Welcome to EromiChat, ${username}!\n\nVerify your email:\n${verifyUrl}\n\nThis link expires in 24 hours.`;

  await getTransporter().sendMail({
    from:    `"${process.env.APP_NAME || 'EromiChat'}" <${process.env.EMAIL_FROM}>`,
    to:      email,
    subject: 'Verify your EromiChat account',
    text,
    html,
  });
};

// ─── Send Password Reset Email ─────────────────────────────────────────────
const sendPasswordResetEmail = async (email, username, token) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${token}`;

  const html = emailWrapper(`
    <h2 style="color:#111827;margin:0 0 16px;">Password Reset Request</h2>
    <p style="color:#4b5563;line-height:1.6;margin:0 0 24px;">
      Hi <strong>${username}</strong>, we received a request to reset your EromiChat password.
    </p>
    <a href="${resetUrl}"
       style="display:inline-block;padding:12px 28px;background:#4F46E5;color:#ffffff;
              text-decoration:none;border-radius:6px;font-weight:bold;font-size:15px;">
      Reset Password
    </a>
    <p style="color:#9ca3af;font-size:13px;margin:24px 0 0;">
      This link expires in <strong>1 hour</strong>.
      If you did not request this, your password will not change.
    </p>
  `);

  const text = `Hi ${username},\n\nReset your EromiChat password:\n${resetUrl}\n\nThis link expires in 1 hour.\n\nIf you didn't request this, ignore this email.`;

  await getTransporter().sendMail({
    from:    `"${process.env.APP_NAME || 'EromiChat'}" <${process.env.EMAIL_FROM}>`,
    to:      email,
    subject: 'Reset your EromiChat password',
    text,
    html,
  });
};

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
