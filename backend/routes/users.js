const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/me', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, name, email, phone, address, role FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/me', async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required' });
    await db.query('UPDATE users SET name=?, phone=?, address=? WHERE id=?', [
      name, phone || null, address || null, req.user.id,
    ]);
    res.json({ message: 'Profile updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/me/password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    const [rows] = await db.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    if (!(await bcrypt.compare(currentPassword || '', rows[0].password))) {
      return res.status(400).json({ message: 'Current password is wrong' });
    }
    await db.query('UPDATE users SET password = ? WHERE id = ?', [
      await bcrypt.hash(newPassword, 10), req.user.id,
    ]);
    res.json({ message: 'Password changed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;