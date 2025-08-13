const express = require('express');
const bcrypt = require('bcryptjs');
const { body, param } = require('express-validator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { getDb } = require('../db');

const usersRouter = express.Router();

usersRouter.use(authenticateToken, requireRole('admin'));

usersRouter.get('/', async (req, res) => {
  const db = await getDb();
  const rows = await db.all('SELECT id, username, role, created_at FROM users ORDER BY id DESC');
  res.json({ users: rows });
});

usersRouter.post(
  '/',
  [
    body('username').isString().trim().notEmpty(),
    body('password').isString().trim().isLength({ min: 6 }),
    body('role').isIn(['admin', 'staff'])
  ],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const { username, password, role } = req.body;
    const existing = await db.get('SELECT id FROM users WHERE username = ?', [username]);
    if (existing) return res.status(400).json({ error: 'Username already exists' });
    const hash = await bcrypt.hash(password, 10);
    const result = await db.run('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)', [username, hash, role]);
    res.status(201).json({ id: result.lastID });
  }
);

usersRouter.put(
  '/:id',
  [param('id').isInt(), body('username').optional().isString().trim(), body('password').optional().isString().isLength({ min: 6 }), body('role').optional().isIn(['admin', 'staff'])],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const { id } = req.params;
    const { username, password, role } = req.body;
    const user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (username) {
      const existing = await db.get('SELECT id FROM users WHERE username = ? AND id != ?', [username, id]);
      if (existing) return res.status(400).json({ error: 'Username already exists' });
    }
    const updates = [];
    const params = [];
    if (username) { updates.push('username = ?'); params.push(username); }
    if (role) { updates.push('role = ?'); params.push(role); }
    if (password) { const hash = await bcrypt.hash(password, 10); updates.push('password_hash = ?'); params.push(hash); }
    if (updates.length === 0) return res.json({ ok: true });
    params.push(id);
    await db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json({ ok: true });
  }
);

usersRouter.delete('/:id', [param('id').isInt()], handleValidation, async (req, res) => {
  const db = await getDb();
  const { id } = req.params;
  await db.run('DELETE FROM users WHERE id = ?', [id]);
  res.json({ ok: true });
});

module.exports = { usersRouter };