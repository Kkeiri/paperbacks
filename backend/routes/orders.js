const express = require('express');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const SHIPPING = { 'Metro Manila': 60, Luzon: 100, Visayas: 150, Mindanao: 150 };
const PAYMENTS = ['Cash on Delivery', 'GCash', 'Bank Transfer'];
const STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
const RETURN_STATUSES = ['requested', 'approved', 'rejected', 'completed'];
const RETURN_DAYS = 7;

// Automatic tracking updates when the admin changes the status
const DEFAULT_EVENTS = {
  paid: ['Payment confirmed', 'Your payment was received. The seller is preparing your order.'],
  shipped: ['In transit', 'Your package was handed over to the courier.'],
  delivered: ['Delivered', 'Your package was delivered. Please check your books and leave a review.'],
  cancelled: ['Cancelled', 'This order was cancelled.'],
};

const addEvent = (conn, orderId, title, description) =>
  conn.query(
    'INSERT INTO order_tracking (order_id, title, description) VALUES (?, ?, ?)',
    [orderId, title, description || null]
  );

// ---------- Place order ----------
router.post('/', requireAuth, async (req, res) => {
  const { shipping_address, phone, region, payment_method, items } = req.body;
  if (!shipping_address || !phone || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ message: 'Address, phone and items are required' });
  }
  if (!Object.hasOwn(SHIPPING, region)) return res.status(400).json({ message: 'Invalid region' });
  if (!PAYMENTS.includes(payment_method)) return res.status(400).json({ message: 'Invalid payment method' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    let subtotal = 0;
    const lines = [];

    for (const item of items) {
      const [rows] = await conn.query(
        'SELECT price, stock, title FROM books WHERE id = ? FOR UPDATE',
        [item.book_id]
      );
      const book = rows[0];
      if (!book) throw new Error(`Book ${item.book_id} not found`);
      if (!Number.isInteger(item.quantity) || item.quantity < 1) throw new Error('Invalid quantity');
      if (book.stock < item.quantity) throw new Error(`Not enough stock for "${book.title}"`);
      subtotal += book.price * item.quantity;
      lines.push({ ...item, price: book.price });
    }

    const fee = SHIPPING[region];
    const total = subtotal + fee;

    const [order] = await conn.query(
      `INSERT INTO orders (user_id, total, shipping_address, phone, region, payment_method, shipping_fee)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, total, shipping_address, phone, region, payment_method, fee]
    );

    for (const l of lines) {
      await conn.query(
        'INSERT INTO order_items (order_id, book_id, quantity, price) VALUES (?, ?, ?, ?)',
        [order.insertId, l.book_id, l.quantity, l.price]
      );
      await conn.query('UPDATE books SET stock = stock - ? WHERE id = ?', [l.quantity, l.book_id]);
    }

    await addEvent(
      conn,
      order.insertId,
      'Order placed',
      payment_method === 'Cash on Delivery'
        ? 'Waiting for the seller to ship your order.'
        : `Waiting for your ${payment_method} payment.`
    );

    await conn.commit();
    res.status(201).json({ order_id: order.insertId, total });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// ---------- My orders (with items, latest tracking update, review and return info) ----------
router.get('/mine', requireAuth, async (req, res) => {
  try {
    const [orders] = await db.query(
      `SELECT o.*,
              (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) AS item_count,
              EXISTS(SELECT 1 FROM delivery_reviews d WHERE d.order_id = o.id) AS has_review,
              (SELECT r.status FROM return_requests r WHERE r.order_id = o.id) AS return_status
       FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    if (orders.length) {
      const ids = orders.map((o) => o.id);
      const [items] = await db.query(
        `SELECT oi.order_id, oi.quantity, oi.price, b.title, b.cover_url
         FROM order_items oi JOIN books b ON b.id = oi.book_id
         WHERE oi.order_id IN (?)`,
        [ids]
      );
      const [events] = await db.query(
        `SELECT t.* FROM order_tracking t
         JOIN (SELECT order_id, MAX(id) AS id FROM order_tracking
               WHERE order_id IN (?) GROUP BY order_id) m ON m.id = t.id`,
        [ids]
      );
      for (const o of orders) {
        o.items = items.filter((i) => i.order_id === o.id);
        o.latest = events.find((e) => e.order_id === o.id) || null;
        o.has_review = !!o.has_review;
      }
    }

    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Admin: all orders ----------
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT o.*, u.name AS customer FROM orders o
       JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Admin: delivery and book condition reviews ----------
router.get('/admin/delivery-reviews', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT d.*, u.name AS user_name FROM delivery_reviews d
       JOIN users u ON u.id = d.user_id ORDER BY d.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Admin: return requests ----------
router.get('/admin/returns', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.*, u.name AS user_name, o.total FROM return_requests r
       JOIN users u ON u.id = r.user_id
       JOIN orders o ON o.id = r.order_id
       ORDER BY r.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/admin/returns/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!RETURN_STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    await db.query('UPDATE return_requests SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Return updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- One order (receipt and track package) - owner or admin ----------
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT o.*,
              DATE_FORMAT(o.est_delivery_from, '%Y-%m-%d') AS est_from,
              DATE_FORMAT(o.est_delivery_to, '%Y-%m-%d') AS est_to,
              u.name AS customer, u.email
       FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`,
      [req.params.id]
    );
    const order = rows[0];
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not allowed' });
    }

    const [items] = await db.query(
      `SELECT oi.*, b.title, b.cover_url FROM order_items oi
       JOIN books b ON b.id = oi.book_id WHERE oi.order_id = ?`,
      [order.id]
    );
    const [tracking] = await db.query(
      'SELECT title, description, created_at FROM order_tracking WHERE order_id = ? ORDER BY id DESC',
      [order.id]
    );
    const [reviews] = await db.query(
      'SELECT delivery_rating, condition_rating, comment, created_at FROM delivery_reviews WHERE order_id = ?',
      [order.id]
    );
    const [returns] = await db.query(
      'SELECT reason, details, status, created_at FROM return_requests WHERE order_id = ?',
      [order.id]
    );

    res.json({
      ...order,
      items,
      tracking,
      review: reviews[0] || null,
      return_request: returns[0] || null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Admin: update delivery status ----------
router.put('/:id/status', requireAuth, requireAdmin, async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT status FROM orders WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!rows.length) throw new Error('Order not found');
    if (rows[0].status === 'cancelled') throw new Error('Cancelled orders cannot be changed');
    const changed = rows[0].status !== status;

    if (status === 'cancelled') {
      await conn.query(
        `UPDATE books b JOIN order_items oi ON oi.book_id = b.id
         SET b.stock = b.stock + oi.quantity WHERE oi.order_id = ?`,
        [req.params.id]
      );
    }
    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);

    if (changed && status === 'shipped') {
      await conn.query(
        `UPDATE orders SET est_delivery_from = DATE_ADD(CURDATE(), INTERVAL 2 DAY),
                           est_delivery_to = DATE_ADD(CURDATE(), INTERVAL 5 DAY)
         WHERE id = ?`,
        [req.params.id]
      );
    }
    if (changed && status === 'delivered') {
      await conn.query('UPDATE orders SET delivered_at = NOW() WHERE id = ?', [req.params.id]);
    }
    if (changed && DEFAULT_EVENTS[status]) {
      await addEvent(conn, req.params.id, ...DEFAULT_EVENTS[status]);
    }

    await conn.commit();
    res.json({ message: 'Status updated' });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// ---------- Admin: courier, tracking number and extra tracking updates ----------
router.put('/:id/tracking', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { courier, tracking_no, title, description } = req.body;
    const [rows] = await db.query('SELECT id FROM orders WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Order not found' });

    await db.query('UPDATE orders SET courier = ?, tracking_no = ? WHERE id = ?', [
      String(courier || '').trim() || null,
      String(tracking_no || '').trim() || null,
      req.params.id,
    ]);
    if (String(title || '').trim()) {
      await addEvent(db, req.params.id, String(title).trim().slice(0, 100), String(description || '').trim().slice(0, 255));
    }
    res.json({ message: 'Tracking saved' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Customer: cancel an unshipped order (stock goes back) ----------
router.put('/:id/cancel', requireAuth, async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT user_id, status FROM orders WHERE id = ? FOR UPDATE', [req.params.id]);
    const order = rows[0];
    if (!order) throw new Error('Order not found');
    if (order.user_id !== req.user.id) throw new Error('Not allowed');
    if (!['pending', 'paid'].includes(order.status)) throw new Error('This order can no longer be cancelled');

    await conn.query(
      `UPDATE books b JOIN order_items oi ON oi.book_id = b.id
       SET b.stock = b.stock + oi.quantity WHERE oi.order_id = ?`,
      [req.params.id]
    );
    await conn.query("UPDATE orders SET status = 'cancelled' WHERE id = ?", [req.params.id]);
    await addEvent(conn, req.params.id, 'Cancelled', 'You cancelled this order.');

    await conn.commit();
    res.json({ message: 'Order cancelled' });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// ---------- Customer: review the delivery and the physical condition of the books ----------
router.post('/:id/delivery-review', requireAuth, async (req, res) => {
  try {
    const delivery = Number(req.body.delivery_rating);
    const condition = Number(req.body.condition_rating);
    const comment = String(req.body.comment || '').trim();
    const valid = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
    if (!valid(delivery) || !valid(condition)) {
      return res.status(400).json({ message: 'Please rate both the delivery and the books (1 to 5)' });
    }

    const [rows] = await db.query('SELECT user_id, status FROM orders WHERE id = ?', [req.params.id]);
    const order = rows[0];
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.user_id !== req.user.id) return res.status(403).json({ message: 'Not allowed' });
    if (order.status !== 'delivered') {
      return res.status(400).json({ message: 'You can review an order after it is delivered' });
    }

    try {
      await db.query(
        `INSERT INTO delivery_reviews (order_id, user_id, delivery_rating, condition_rating, comment)
         VALUES (?, ?, ?, ?, ?)`,
        [req.params.id, req.user.id, delivery, condition, comment || null]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ message: 'You already reviewed this order' });
      }
      throw err;
    }
    res.status(201).json({ message: 'Thank you for your review!' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Customer: request a return (within 7 days of delivery) ----------
router.post('/:id/return', requireAuth, async (req, res) => {
  try {
    const reason = String(req.body.reason || '').trim().slice(0, 100);
    const details = String(req.body.details || '').trim();
    if (!reason) return res.status(400).json({ message: 'Please choose a reason' });

    const [rows] = await db.query(
      `SELECT user_id, status,
              COALESCE(delivered_at, created_at) >= DATE_SUB(NOW(), INTERVAL ? DAY) AS in_window
       FROM orders WHERE id = ?`,
      [RETURN_DAYS, req.params.id]
    );
    const order = rows[0];
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.user_id !== req.user.id) return res.status(403).json({ message: 'Not allowed' });
    if (order.status !== 'delivered') {
      return res.status(400).json({ message: 'Only delivered orders can be returned' });
    }
    if (!order.in_window) {
      return res.status(400).json({ message: `Returns are accepted within ${RETURN_DAYS} days of delivery` });
    }

    try {
      await db.query(
        'INSERT INTO return_requests (order_id, user_id, reason, details) VALUES (?, ?, ?, ?)',
        [req.params.id, req.user.id, reason, details || null]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ message: 'A return was already requested for this order' });
      }
      throw err;
    }
    await addEvent(db, req.params.id, 'Return requested', reason);
    res.status(201).json({ message: 'Return request sent' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;