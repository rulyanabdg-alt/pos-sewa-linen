const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { authRouter } = require('./routes/auth');
const { usersRouter } = require('./routes/users');
const { itemsRouter } = require('./routes/items');
const { transactionsRouter } = require('./routes/transactions');
const { deliveriesRouter } = require('./routes/deliveries');
const { settingsRouter } = require('./routes/settings');
const { reportsRouter } = require('./routes/reports');

const app = express();

app.use(helmet());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || '*', credentials: false }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/items', itemsRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/deliveries', deliveriesRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/reports', reportsRouter);

// Not found handler
app.use((req, res, next) => {
  res.status(404).json({ error: 'Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

module.exports = app;