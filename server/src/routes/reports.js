const express = require('express');
const { query } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { getDb } = require('../db');

const reportsRouter = express.Router();

reportsRouter.use(authenticateToken);

reportsRouter.get(
  '/transactions.csv',
  [query('from').optional().isISO8601().toDate(), query('to').optional().isISO8601().toDate()],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const { from, to } = req.query;
    let where = '1=1';
    const params = [];
    if (from) { where += ' AND date >= ?'; params.push(new Date(from).toISOString()); }
    if (to) { where += ' AND date <= ?'; params.push(new Date(to).toISOString()); }
    const rows = await db.all(`SELECT id, date, subtotal, vat, delivery_fee, total FROM transactions WHERE ${where} ORDER BY id DESC`, params);
    const header = 'id,date,subtotal,vat,delivery_fee,total\n';
    const csv = header + rows.map(r => [r.id, r.date, r.subtotal, r.vat, r.delivery_fee, r.total].join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
    res.send(csv);
  }
);

module.exports = { reportsRouter };