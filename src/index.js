const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
require("dotenv").config();

// Importing all routes 
const authRoutes = require("./routes/auth");
const memberRoutes = require("./routes/memberRoute");
const adjustmentsRoutes = require("./routes/adjustments");
const farmsRoutes = require("./routes/farmsRoute");
const flocksRoutes = require("./routes/flocksRoute");
const dailyLogsRoute = require("./routes/dailyLogsRoute");
const feedRoutes = require("./routes/feed");
const financeRoutes = require("./routes/finance");
const syncRoutes = require("./routes/sync");
const metricRoutes = require("./routes/metrics");
const vaccinationsRoutes = require("./routes/vaccinations");
const reportsRoute = require("./routes/reportsRoute");
const alertsRoutes = require("./routes/alerts");
const birdTypeRoutes = require("./routes/birdTypeRoute");
const farmManagementRoutes = require("./routes/memberRoute");
const activityRoutes = require("./routes/activityRoute");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// Health Check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "poultrybook-backend",
    time: new Date().toISOString(),
  });
});
app.get("/api/v1/health", (req, res) => {
  res.json({ status: "ok" });
});

// Mount Routes (Version 1)
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1", memberRoutes); 
app.use("/api/v1/adjustments", adjustmentsRoutes);
app.use("/api/v1/farms", farmsRoutes);
app.use("/api/v1/flocks", flocksRoutes);
app.use("/api/v1/logs", dailyLogsRoute);
app.use("/api/v1/feed", feedRoutes);
app.use("/api/v1/finance", financeRoutes);
app.use("/api/v1/sync", syncRoutes);
app.use("/api/v1/metrics", metricRoutes);
app.use("/api/v1/vaccinations", vaccinationsRoutes);
app.use("/api/v1/reports", reportsRoute);
app.use("/api/v1/alerts", alertsRoutes);
app.use("/api/v1/bird-type", birdTypeRoutes);
app.use("/api/v1/", farmManagementRoutes);
app.use("/api/v1/activities", activityRoutes);
app.use("/api/v1/bird-types", birdTypeRoutes); 

// Root Route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to the PoultryBook API",
    status: "Live",
    version: "v1",
    documentation: "API routes start at /api/v1/auth, /api/v1/flocks, etc.",
  });
});

// Start Server
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`PoultryBook backend running on http://localhost:${PORT}`);
});