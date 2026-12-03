const express = require('express');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/summary', async (req, res) => {
  try {
    const notCancelled = `o.status <> 'cancelled'`;

    const [[sales]] = await db.query(
      `SELECT COALESCE(SUM(total),0) AS revenue, COUNT(*) AS orders
       FROM orders o WHERE ${notCancelled}`
    );
    const [[sold]] = await db.query(
      `SELECT COALESCE(SUM(oi.quantity),0) AS books_sold
       FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE ${notCancelled}`
    );
    const [topBooks] = await db.query(
      `SELECT b.title, SUM(oi.quantity) AS sold, SUM(oi.quantity * oi.price) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN books b ON b.id = oi.book_id
       WHERE ${notCancelled}
       GROUP BY b.id ORDER BY sold DESC LIMIT 5`
    );
    const [byCategory] = await db.query(
      `SELECT COALESCE(c.name, 'Uncategorized') AS category,
              SUM(oi.quantity * oi.price) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN books b ON b.id = oi.book_id
       LEFT JOIN categories c ON c.id = b.category_id
       WHERE ${notCancelled}
       GROUP BY category ORDER BY revenue DESC`
    );

    const [[stock]] = await db.query(
      `SELECT COUNT(*) AS titles, COALESCE(SUM(stock),0) AS units,
              COALESCE(SUM(stock = 0),0) AS out_of_stock,
              COALESCE(SUM(stock > 0 AND stock <= 5),0) AS low
       FROM books`
    );
    const [lowStock] = await db.query(
      'SELECT id, title, stock FROM books WHERE stock <= 5 ORDER BY stock, title LIMIT 10'
    );

    const [delivery] = await db.query('SELECT status, COUNT(*) AS count FROM orders GROUP BY status');

    const [[reviewTotals]] = await db.query(
      'SELECT COUNT(*) AS total, COALESCE(ROUND(AVG(rating),1),0) AS average FROM reviews'
    );
    const [distribution] = await db.query(
      'SELECT rating, COUNT(*) AS count FROM reviews GROUP BY rating'
    );
    const [topRated] = await db.query(
      `SELECT b.title, ROUND(AVG(r.rating),1) AS average, COUNT(*) AS count
       FROM reviews r JOIN books b ON b.id = r.book_id
       GROUP BY b.id ORDER BY average DESC, count DESC LIMIT 5`
    );

    res.json({
      sales: { ...sales, books_sold: sold.books_sold, topBooks, byCategory },
      stock: { ...stock, lowStock },
      delivery,
      reviews: { ...reviewTotals, distribution, topRated },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/customers', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, email, phone, address, created_at FROM users
       WHERE role = 'customer' ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/reviews', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, b.title, u.name AS user_name
       FROM reviews r
       JOIN books b ON b.id = r.book_id
       JOIN users u ON u.id = r.user_id
       ORDER BY r.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
