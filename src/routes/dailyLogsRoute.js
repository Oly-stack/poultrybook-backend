const authenticate = require("../middleware/auth");

const express = require("express");
const prisma = require("../prisma");

const {
  createLog,
  getFlockDailyLogs,
} = require("../controllers/dailyLogsController");

const router = express.Router();

const { updateLog } = require("../controllers/dailyLogsController");
router.patch("/:id", authenticate, updateLog);

// Create a daily log using POST /api/logs
router.post("/", authenticate, createLog);

// Fetch all daily logs for a flock using GET /api/logs/:flockId
router.get("/:flockId", authenticate, getFlockDailyLogs);

module.exports = router;
