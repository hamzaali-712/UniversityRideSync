const nodemailer = require('nodemailer');
const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  SMTP_FROM,
  BREVO_API_KEY,
  RESEND_API_KEY,
  NODE_ENV,
} = require('../config/env');

let cachedTransporter = null;

const getSenderEmail = () => SMTP_FROM || SMTP_USER || 'no-reply@uniridesync.dev';

/**
 * Send email over HTTPS (port 443) for cloud hosts like Render Free Tier that block SMTP ports 25/465/587.
 */
const sendViaBrevo = async ({ to, subject, html }) => {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': BREVO_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'UniRideSync', email: getSenderEmail() },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Brevo API error (${res.status}): ${errText}`);
  }
};

const sendViaResend = async ({ to, subject, html }) => {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `UniRideSync <${getSenderEmail()}>`,
      to: [to],
      subject,
      html,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Resend API error (${res.status}): ${errText}`);
  }
};

const getTransporter = async () => {
  if (cachedTransporter) return cachedTransporter;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      family: 4,
      pool: true,
      maxConnections: 3,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
    return cachedTransporter;
  }

  if (NODE_ENV === 'production') {
    throw new Error('Email provider not configured. Set BREVO_API_KEY, RESEND_API_KEY, or SMTP credentials.');
  }

  const testAccount = await nodemailer.createTestAccount();
  cachedTransporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
  return cachedTransporter;
};

const deliverEmail = async ({ to, subject, html }) => {
  if (BREVO_API_KEY) {
    await sendViaBrevo({ to, subject, html });
    return;
  }
  if (RESEND_API_KEY) {
    await sendViaResend({ to, subject, html });
    return;
  }

  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: `"UniRideSync" <${getSenderEmail()}>`,
    to,
    subject,
    html,
  });

  if (NODE_ENV !== 'production' && NODE_ENV !== 'test') {
    console.log(`[Mailer] Email sent to ${to}. Preview: ${nodemailer.getTestMessageUrl(info)}`);
  }
};

const sendOtpEmail = async (to, otp, purpose = 'verification') => {
  const isReset = purpose === 'reset';
  const subject = isReset ? 'Reset your UniRideSync password' : 'Verify your UniRideSync account';
  const title = isReset ? 'Password Reset Code' : 'University Email Verification';
  const expiryText = isReset ? '15 minutes' : '30 minutes';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #DFDFD6;border-radius:12px;background:#FFFFFF;">
      <h2 style="color:#141413;margin-top:0;">UniRideSync — ${title}</h2>
      <p style="color:#52524C;">Your one-time code is:</p>
      <div style="font-size:34px;font-weight:800;letter-spacing:8px;color:#141413;background:#C1F11D;border-radius:10px;text-align:center;padding:14px 0;margin:16px 0;">
        ${otp}
      </div>
      <p style="color:#52524C;">This code expires in <strong>${expiryText}</strong>. Do not share it with anyone.</p>
      <hr style="border:none;border-top:1px solid #ECECE4;margin:20px 0;" />
      <p style="font-size:12px;color:#888;">If you did not request this on UniRideSync, you can safely ignore this email.</p>
    </div>
  `;

  await deliverEmail({ to, subject, html });
};

const sendNotificationEmail = async (to, subject, bodyHtml) => {
  try {
    await deliverEmail({ to, subject, html: bodyHtml });
  } catch (err) {
    console.error('[Mailer] Failed to send notification email:', err.message);
  }
};

module.exports = { sendOtpEmail, sendNotificationEmail };
