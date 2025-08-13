const express = require('express');
const { body, param } = require('express-validator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { getDb } = require('../db');

const itemsRouter = express.Router();

itemsRouter.use(authenticateToken);

itemsRouter.get('/', async (req, res) => {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM items ORDER BY id DESC');
  res.json({ items: rows });
});

itemsRouter.get('/:id', [param('id').isInt()], handleValidation, async (req, res) => {
  const db = await getDb();
  const { id } = req.params;
  const item = await db.get('SELECT * FROM items WHERE id = ?', [id]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json({ item });
});

itemsRouter.post(
  '/',
  requireRole(['admin', 'staff']),
  [body('name').isString().trim().notEmpty(), body('description').optional().isString().trim(), body('price').isFloat({ min: 0 }), body('stock').optional().isInt({ min: 0 })],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const { name, description = '', price, stock = 0 } = req.body;
    const result = await db.run('INSERT INTO items (name, description, price, stock) VALUES (?, ?, ?, ?)', [name, description, price, stock]);
    res.status(201).json({ id: result.lastID });
  }
);

itemsRouter.put(
  '/:id',
  requireRole(['admin', 'staff']),
  [param('id').isInt(), body('name').optional().isString().trim(), body('description').optional().isString().trim(), body('price').optional().isFloat({ min: 0 }), body('stock').optional().isInt({ min: 0 }), body('active').optional().isInt({ min: 0, max: 1 })],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const { id } = req.params;
    const { name, description, price, stock, active } = req.body;
    const item = await db.get('SELECT * FROM items WHERE id = ?', [id]);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    const updates = [];
    const params = [];
    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (description !== undefined) { updates.push('description = ?'); params.push(description); }
    if (price !== undefined) { updates.push('price = ?'); params.push(price); }
    if (stock !== undefined) { updates.push('stock = ?'); params.push(stock); }
    if (active !== undefined) { updates.push('active = ?'); params.push(active); }
    if (updates.length === 0) return res.json({ ok: true });
    params.push(id);
    await db.run(`UPDATE items SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json({ ok: true });
  }
);

itemsRouter.delete('/:id', requireRole(['admin', 'staff']), [param('id').isInt()], handleValidation, async (req, res) => {
  const db = await getDb();
  const { id } = req.params;
  await db.run('DELETE FROM items WHERE id = ?', [id]);
  res.json({ ok: true });
});

itemsRouter.post('/:id/adjust', requireRole(['admin', 'staff']), [param('id').isInt(), body('delta').isInt()], handleValidation, async (req, res) => {
  const db = await getDb();
  const { id } = req.params;
  const { delta } = req.body;
  const item = await db.get('SELECT * FROM items WHERE id = ?', [id]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  const newStock = item.stock + delta;
  if (newStock < 0) return res.status(400).json({ error: 'Insufficient stock' });
  await db.run('UPDATE items SET stock = ? WHERE id = ?', [newStock, id]);
  res.json({ ok: true, stock: newStock });
});

module.exports = { itemsRouter };