const express = require("express");
const cors = require("cors");
require("dotenv").config();

const morgan = require("morgan");
const syncRoutes = require("./routes/sync");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const feedRoutes = require("./routes/feed");
const financeRoutes = require("./routes/finance");

// Import routes
const auth = require("./routes/auth");
const router = require("./routes/members");
const adjustments = require("./routes/adjustments");
const farmsRoute = require("./routes/farmsRoute");
const flocksRoute = require("./routes/flocksRoute");

// Import all routes
const authRoutes = require("./routes/auth");
const membersRoutes = require("./routes/members");
const adjustmentsRoutes = require("./routes/adjustments");
const farmsRoutes = require("./routes/farmsRoute");
const flocksRoutes = require("./routes/flocksRoute");
const dailyLogsRoute = require("./routes/dailyLogsRoute");
const feedRoutes = require("./routes/feed");
const financeRoutes = require("./routes/finance");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "poultrybook-backend",
    time: new Date().toISOString(),
  });
});

// Health Check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "poultrybook-backend",
    time: new Date().toISOString(),
  });
});

app.use("/api/auth", auth);
app.use("/api/members", router);
app.use("/api/adjustments", adjustments);
app.use("/api/farms", farmsRoute);
app.use("/api/flocks", flocksRoute);
app.use("/api/feed", feedRoutes);
app.use("/api/finance", financeRoutes);

// Mount Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/members", membersRoutes);
app.use("/api/v1/adjustments", adjustmentsRoutes);
app.use("/api/v1/farms", farmsRoutes);
app.use("/api/v1/flocks", flocksRoutes);
app.use("/api/v1/logs", flocksRoutes);
app.use("/api/v1/feed", feedRoutes);
app.use("/api/v1/finance", financeRoutes);
app.use("/api/v1/sync", syncRoutes);

// Root Route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to the PoultryBook API",
    status: "Live",
    documentation: "API routes start at /api/auth, /api/flocks, etc.",
  });
});

// Start Server
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`PoultryBook backend running on http://localhost:${PORT}`);
});
