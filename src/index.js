const express = require('express');
const cors = require('cors');

require('dotenv').config();

const authRoutes = require('./routes/auth');
const feedRoutes = require('./routes/feed');
const financeRoutes = require('./routes/finance');

const app = express();
app.use(cors());
app.use(express.json()); // <-- Crucial: this allows Express to read JSON bodies

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'poultrybook-backend', time: new Date().toISOString()});
});

app.use('/api/auth', authRoutes);

app.use("/api/feed", feedRoutes);
app.use("/api/finance", financeRoutes);


const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`PoultryBook backend running on http://localhost:${PORT}`);
});
