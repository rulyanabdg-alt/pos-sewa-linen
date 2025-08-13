const bcrypt = require('bcryptjs');
const { getDb } = require('../db');

const DEFAULT_TEMPLATE = `<!doctype html>
<html>
<head>
  <meta charset=\"utf-8\" />
  <style>
    body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
    h1 { margin-bottom: 8px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    tfoot td { font-weight: bold; }
    .right { text-align: right; }
  </style>
</head>
<body>
  <h1>Proforma Invoice</h1>
  <div>Invoice #: {{TRANSACTION_ID}}</div>
  <div>Date: {{DATE}}</div>
  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th class=\"right\">Qty</th>
        <th class=\"right\">Price</th>
        <th class=\"right\">Line Total</th>
      </tr>
    </thead>
    <tbody>
      {{ITEM_ROWS}}
    </tbody>
    <tfoot>
      <tr>
        <td colspan=\"3\" class=\"right\">Subtotal</td>
        <td class=\"right\">{{SUBTOTAL}}</td>
      </tr>
      <tr>
        <td colspan=\"3\" class=\"right\">Delivery Fee</td>
        <td class=\"right\">{{DELIVERY_FEE}}</td>
      </tr>
      <tr>
        <td colspan=\"3\" class=\"right\">VAT ({{VAT_PERCENT}}%)</td>
        <td class=\"right\">{{VAT}}</td>
      </tr>
      <tr>
        <td colspan=\"3\" class=\"right\">Total</td>
        <td class=\"right\">{{TOTAL}}</td>
      </tr>
    </tfoot>
  </table>
</body>
</html>`;

async function initializeDatabase() {
  const db = await getDb();
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT CHECK(role IN ('admin','staff')) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      vat_percentage REAL NOT NULL DEFAULT 11.0,
      delivery_fee REAL NOT NULL DEFAULT 0,
      default_language TEXT NOT NULL DEFAULT 'en',
      invoice_template TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      user_id INTEGER,
      subtotal REAL NOT NULL,
      vat REAL NOT NULL,
      delivery_fee REAL NOT NULL,
      total REAL NOT NULL,
      notes TEXT,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS transaction_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY(transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
      FOREIGN KEY(item_id) REFERENCES items(id)
    );

    CREATE TABLE IF NOT EXISTS deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id INTEGER,
      address TEXT,
      fee REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
    );
  `);

  const settings = await db.get('SELECT * FROM settings WHERE id = 1');
  if (!settings) {
    await db.run('INSERT INTO settings (id, vat_percentage, delivery_fee, default_language, invoice_template) VALUES (1, ?, ?, ?, ?)', [11.0, 0, 'en', DEFAULT_TEMPLATE]);
  }

  const adminUser = await db.get("SELECT * FROM users WHERE username = ?", [process.env.ADMIN_USERNAME || 'admin']);
  if (!adminUser) {
    const password = process.env.ADMIN_PASSWORD || 'admin123';
    const hash = await bcrypt.hash(password, 10);
    await db.run('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)', [process.env.ADMIN_USERNAME || 'admin', hash, 'admin']);
    console.log('Seeded default admin user');
  }
}

module.exports = { initializeDatabase };