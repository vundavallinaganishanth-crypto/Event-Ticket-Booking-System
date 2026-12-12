require('dotenv').config();
const app = require('./app');
const connectDb = require('./config/db');

const port = process.env.PORT || 5000;
connectDb()
  .then(() => app.listen(port, () => console.log(`API running on http://localhost:${port}`)))
  .catch((err) => { console.error('Could not connect to MongoDB:', err.message); process.exit(1); });
