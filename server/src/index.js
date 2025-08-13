require('dotenv').config();
const app = require('./app');
const { initializeDatabase } = require('./models/init');

const port = process.env.PORT || 4000;

(async () => {
  await initializeDatabase();
  app.listen(port, () => {
    console.log(`API server listening on http://localhost:${port}`);
  });
})();