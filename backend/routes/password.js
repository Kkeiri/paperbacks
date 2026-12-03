const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');

const router = express.Router();

// Forgot password: set a new password using the account email.
// There is no email link or code check here (school project / demo).
// Add ALLOW_DIRECT_RESET=false to .env to turn this off before going live.
router.post('/recover-password', async (req, res) => {
  try {
    if (process.env.ALLOW_DIRECT_RESET === 'false') {
      return res.status(403).json({ message: 'Password recovery is turned off.' });
    }

    const email = String(req.body.email || '').trim().toLowerCase();
    const newPassword = String(req.body.newPassword || '');

    if (!email || !newPassword) {
      return res.status(400).json({ message: 'Email and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const [rows] = await db.query('SELECT id FROM users WHERE LOWER(email) = ?', [email]);
    if (!rows.length) {
      return res.status(404).json({ message: 'No account found with that email.' });
    }

    await db.query('UPDATE users SET password = ? WHERE id = ?', [
      await bcrypt.hash(newPassword, 10),
      rows[0].id,
    ]);

    res.json({ message: 'Password changed. You can now log in.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

module.exports = router;