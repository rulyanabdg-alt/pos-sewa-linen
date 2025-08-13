const express = require('express');
const { body, param } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { getDb } = require('../db');

const deliveriesRouter = express.Router();

deliveriesRouter.use(authenticateToken);

deliveriesRouter.get('/', async (req, res) => {
  const db = await getDb();
  const rows = await db.all(
    `SELECT d.*, t.total AS transaction_total
     FROM deliveries d LEFT JOIN transactions t ON d.transaction_id = t.id
     ORDER BY d.id DESC`
  );
  res.json({ deliveries: rows });
});

deliveriesRouter.post(
  '/',
  [body('transaction_id').optional().isInt(), body('address').optional().isString(), body('fee').optional().isFloat({ min: 0 }), body('status').optional().isString()],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const settings = await db.get('SELECT * FROM settings WHERE id = 1');
    const fee = req.body.fee !== undefined ? Number(req.body.fee) : (settings?.delivery_fee ?? 0);
    const { transaction_id = null, address = '', status = 'pending' } = req.body;
    const result = await db.run('INSERT INTO deliveries (transaction_id, address, fee, status) VALUES (?, ?, ?, ?)', [transaction_id, address, fee, status]);
    res.status(201).json({ id: result.lastID });
  }
);

deliveriesRouter.put(
  '/:id',
  [param('id').isInt(), body('transaction_id').optional().isInt(), body('address').optional().isString(), body('fee').optional().isFloat({ min: 0 }), body('status').optional().isString()],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const { id } = req.params;
    const delivery = await db.get('SELECT * FROM deliveries WHERE id = ?', [id]);
    if (!delivery) return res.status(404).json({ error: 'Delivery not found' });
    const updates = [];
    const params = [];
    for (const key of ['transaction_id', 'address', 'fee', 'status']) {
      if (req.body[key] !== undefined) { updates.push(`${key} = ?`); params.push(req.body[key]); }
    }
    if (updates.length === 0) return res.json({ ok: true });
    params.push(id);
    await db.run(`UPDATE deliveries SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json({ ok: true });
  }
);

deliveriesRouter.delete('/:id', [param('id').isInt()], handleValidation, async (req, res) => {
  const db = await getDb();
  const { id } = req.params;
  await db.run('DELETE FROM deliveries WHERE id = ?', [id]);
  res.json({ ok: true });
});

module.exports = { deliveriesRouter };