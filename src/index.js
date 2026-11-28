const express = require('express');
const cors = require('cors');
const router = require('./routes/members');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const adjustmentsRoutes = require('./routes/adjustments');

const app = express();
app.use(cors());
app.use(express.json()); // <-- Crucial: this allows Express to read JSON bodies

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'poultrybook-backend', time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/members', router);
app.use('/api/adjustments', adjustmentsRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`PoultryBook backend running on http://localhost:${PORT}`);
});