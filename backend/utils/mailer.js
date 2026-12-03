const nodemailer = require('nodemailer');

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function sendResetEmail(to, name, link) {
  // Email not set up yet: show the link in the backend terminal instead
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log(`\n[DEV] Email is not set up. Password reset link for ${to}:\n${link}\n`);
    return;
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  await transporter.sendMail({
    from: `"Paperbacks" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Reset your Paperbacks password',
    text: `Hi ${name},\n\nUse this link to reset your password (valid for 15 minutes):\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
    html: `
      <p>Hi ${escapeHtml(name)},</p>
      <p>Click the button below to reset your Paperbacks password. The link is valid for 15 minutes.</p>
      <p><a href="${link}" style="background:#6b4226;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;">Reset Password</a></p>
      <p>If you did not ask for this, you can ignore this email.</p>
    `,
  });
}

module.exports = { sendResetEmail };