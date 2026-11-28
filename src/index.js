
const express = require('express');
const cors = require('cors');
const router = require('./routes/members');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const adjustmentsRoutes = require('./routes/adjustments');
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const morgan = require("morgan");

const authRoutes = require("./routes/auth");
const farmRoutes = require("./routes/farmsRoute");
const flockRoutes = require("./routes/flocksRoute");

const app = express();
app.use(cors());
app.use(express.json()); // <-- Crucial: this allows Express to read JSON bodies
app.use(morgan("dev"));

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "poultrybook-backend",
    time: new Date().toISOString(),
  });
});


app.use('/api/auth', authRoutes);
app.use('/api/members', router);
app.use('/api/adjustments', adjustmentsRoutes);

app.get('/', (req, res) => {
  res.json({ 
    message: "Welcome to the PoultryBook API", 
    status: "Live",
    documentation: "API routes start at /api/auth, /api/flocks, etc."
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/farms", farmRoutes);
app.use("/api/flocks", flockRoutes);


const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`PoultryBook backend running on http://localhost:${PORT}`);
});
