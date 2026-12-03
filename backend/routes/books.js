const express = require('express');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const BOOK_SELECT = `
  SELECT b.*, a.name AS author_name, c.name AS category_name,
         ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(r.id) AS review_count
  FROM books b
  JOIN authors a ON a.id = b.author_id
  LEFT JOIN categories c ON c.id = b.category_id
  LEFT JOIN reviews r ON r.book_id = b.id
`;

// Find the author by name, or create a new author when the name is new
async function resolveAuthor(body) {
  const name = String(body.author_name || '').trim();
  if (!name) return body.author_id || null;

  const [found] = await db.query('SELECT id FROM authors WHERE LOWER(name) = LOWER(?) LIMIT 1', [name]);
  if (found.length) return found[0].id;

  const [created] = await db.query('INSERT INTO authors (name, is_filipino) VALUES (?, ?)', [
    name,
    !!(body.author_filipino || body.is_filipino),
  ]);
  return created.insertId;
}

// READ all (query: ?search=&category=&filipino=1)
router.get('/', async (req, res) => {
  try {
    const { search, category, filipino } = req.query;
    const where = [];
    const params = [];

    if (search) {
      where.push('(b.title LIKE ? OR a.name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (category) {
      where.push('b.category_id = ?');
      params.push(category);
    }
    if (filipino === '1') where.push('b.is_filipino = TRUE');

    const sql =
      BOOK_SELECT +
      (where.length ? ' WHERE ' + where.join(' AND ') : '') +
      ' GROUP BY b.id ORDER BY b.created_at DESC, b.id DESC';

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// READ one
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(BOOK_SELECT + ' WHERE b.id = ? GROUP BY b.id', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Book not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CREATE (admin)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, category_id, description, price, stock, cover_url, is_filipino } = req.body;
    const author_id = await resolveAuthor(req.body);
    if (!title || !author_id || price == null || price === '') {
      return res.status(400).json({ message: 'Title, author and price are required' });
    }
    const [result] = await db.query(
      `INSERT INTO books (title, author_id, category_id, description, price, stock, cover_url, is_filipino)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, author_id, category_id || null, description || null, price, stock || 0, cover_url || null, !!is_filipino]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// UPDATE (admin)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, category_id, description, price, stock, cover_url, is_filipino } = req.body;
    const author_id = await resolveAuthor(req.body);
    if (!title || !author_id || price == null || price === '') {
      return res.status(400).json({ message: 'Title, author and price are required' });
    }
    const [result] = await db.query(
      `UPDATE books SET title=?, author_id=?, category_id=?, description=?, price=?, stock=?, cover_url=?, is_filipino=?
       WHERE id=?`,
      [title, author_id, category_id || null, description || null, price, stock || 0, cover_url || null, !!is_filipino, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Book not found' });
    res.json({ message: 'Updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE (admin)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM books WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Book not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ message: 'Cannot delete: this book is part of existing orders' });
    }
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;