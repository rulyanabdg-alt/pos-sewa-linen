const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const { handleValidation } = require('../middleware/validate');
const { getDb } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const authRouter = express.Router();

authRouter.post(
  '/login',
  [body('username').isString().trim().notEmpty(), body('password').isString().trim().notEmpty()],
  handleValidation,
  async (req, res) => {
    const db = await getDb();
    const { username, password } = req.body;
    const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET || 'devsecret',
      { expiresIn: '12h' }
    );
    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
  }
);

authRouter.get('/me', authenticateToken, async (req, res) => {
  res.json({ user: req.user });
});

module.exports = { authRouter };