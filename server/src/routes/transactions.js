const express = require('express');
const { body, query, param } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { getDb } = require('../db');

const transactionsRouter = express.Router();

transactionsRouter.use(authenticateToken);

transactionsRouter.get(
  '/',
  [
    query('from').optional().isISO8601().toDate(),
    query('to').optional().isISO8601().toDate()
  ],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const { from, to } = req.query;
    let where = '1=1';
    const params = [];
    if (from) { where += ' AND date >= ?'; params.push(new Date(from).toISOString()); }
    if (to) { where += ' AND date <= ?'; params.push(new Date(to).toISOString()); }
    const rows = await db.all(`SELECT * FROM transactions WHERE ${where} ORDER BY id DESC`, params);
    res.json({ transactions: rows });
  }
);

transactionsRouter.get('/:id', [param('id').isInt()], handleValidation, async (req, res) => {
  const db = await getDb();
  const { id } = req.params;
  const tx = await db.get('SELECT * FROM transactions WHERE id = ?', [id]);
  if (!tx) return res.status(404).json({ error: 'Transaction not found' });
  const items = await db.all(
    'SELECT ti.*, i.name FROM transaction_items ti JOIN items i ON ti.item_id = i.id WHERE ti.transaction_id = ?',
    [id]
  );
  res.json({ transaction: tx, items });
});

transactionsRouter.post(
  '/',
  [body('items').isArray({ min: 1 }), body('items.*.item_id').isInt(), body('items.*.quantity').isInt({ min: 1 }), body('delivery_fee').optional().isFloat({ min: 0 })],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const { items, delivery_fee } = req.body;
    const settings = await db.get('SELECT * FROM settings WHERE id = 1');
    const vatPercent = settings?.vat_percentage ?? 11.0;
    const deliveryFee = delivery_fee !== undefined ? Number(delivery_fee) : (settings?.delivery_fee ?? 0);

    // Load current items
    const itemIds = items.map(it => it.item_id);
    const placeholders = itemIds.map(() => '?').join(',');
    const dbItems = await db.all(`SELECT * FROM items WHERE id IN (${placeholders})`, itemIds);
    const idToItem = new Map(dbItems.map(it => [it.id, it]));

    // Validate availability and compute subtotal
    let subtotal = 0;
    for (const line of items) {
      const storeItem = idToItem.get(line.item_id);
      if (!storeItem) return res.status(400).json({ error: `Item ${line.item_id} not found` });
      if (storeItem.stock < line.quantity) {
        return res.status(400).json({ error: `Insufficient stock for item ${storeItem.name}` });
      }
      subtotal += storeItem.price * line.quantity;
    }

    const vatBase = subtotal + deliveryFee;
    const vat = (vatPercent / 100) * vatBase;
    const total = subtotal + deliveryFee + vat;

    try {
      await db.exec('BEGIN TRANSACTION');
      const txResult = await db.run(
        'INSERT INTO transactions (user_id, subtotal, vat, delivery_fee, total) VALUES (?, ?, ?, ?, ?)',
        [req.user?.id || null, subtotal, vat, deliveryFee, total]
      );
      const txId = txResult.lastID;
      for (const line of items) {
        const storeItem = idToItem.get(line.item_id);
        await db.run(
          'INSERT INTO transaction_items (transaction_id, item_id, quantity, price) VALUES (?, ?, ?, ?)',
          [txId, storeItem.id, line.quantity, storeItem.price]
        );
        await db.run('UPDATE items SET stock = stock - ? WHERE id = ?', [line.quantity, storeItem.id]);
      }
      await db.exec('COMMIT');
      res.status(201).json({ id: txId, subtotal, vat, delivery_fee: deliveryFee, total });
    } catch (e) {
      await db.exec('ROLLBACK');
      console.error(e);
      res.status(500).json({ error: 'Failed to create transaction' });
    }
  }
);

module.exports = { transactionsRouter };