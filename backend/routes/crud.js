const express = require('express');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

module.exports = (table, fields) => {
  const router = express.Router();
  const pick = (body) => fields.map((f) => (body[f] === undefined ? null : body[f]));

  router.get('/', async (req, res) => {
    try {
      const [rows] = await db.query(`SELECT * FROM ${table} ORDER BY name`);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  router.post('/', requireAuth, requireAdmin, async (req, res) => {
    try {
      if (!req.body.name) return res.status(400).json({ message: 'Name is required' });
      const [r] = await db.query(
        `INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`,
        pick(req.body)
      );
      res.status(201).json({ id: r.insertId });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      if (!req.body.name) return res.status(400).json({ message: 'Name is required' });
      await db.query(
        `UPDATE ${table} SET ${fields.map((f) => `${f}=?`).join(',')} WHERE id=?`,
        [...pick(req.body), req.params.id]
      );
      res.json({ message: 'Updated' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      await db.query(`DELETE FROM ${table} WHERE id = ?`, [req.params.id]);
      res.json({ message: 'Deleted' });
    } catch (err) {
      if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(400).json({ message: 'Cannot delete: it is still used by books' });
      }
      res.status(500).json({ message: err.message });
    }
  });

  return router;
};