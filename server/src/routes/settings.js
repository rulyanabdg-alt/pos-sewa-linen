const express = require('express');
const { body } = require('express-validator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { getDb } = require('../db');

const settingsRouter = express.Router();

settingsRouter.use(authenticateToken);

settingsRouter.get('/', async (req, res) => {
  const db = await getDb();
  const settings = await db.get('SELECT * FROM settings WHERE id = 1');
  res.json({ settings });
});

settingsRouter.put(
  '/',
  requireRole('admin'),
  [
    body('vat_percentage').optional().isFloat({ min: 0, max: 100 }),
    body('delivery_fee').optional().isFloat({ min: 0 }),
    body('default_language').optional().isIn(['en', 'id']),
    body('invoice_template').optional().isString()
  ],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const fields = ['vat_percentage', 'delivery_fee', 'default_language', 'invoice_template'];
    const updates = [];
    const params = [];
    for (const key of fields) {
      if (req.body[key] !== undefined) { updates.push(`${key} = ?`); params.push(req.body[key]); }
    }
    if (updates.length === 0) return res.json({ ok: true });
    await db.run(`UPDATE settings SET ${updates.join(', ')} WHERE id = 1`, params);
    const settings = await db.get('SELECT * FROM settings WHERE id = 1');
    res.json({ settings });
  }
);

module.exports = { settingsRouter };