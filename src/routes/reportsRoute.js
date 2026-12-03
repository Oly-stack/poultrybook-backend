const express = require("express");
const authenticate = require("../middleware/auth");
const requireRole = require("../middleware/rbac"); // <-- Added import
const { getReport } = require("../controllers/reportsController");

const router = express.Router();

// Only OWNER can download financial/performance reports
router.get("/export/:flockId", authenticate, requireRole(["OWNER"]), getReport); 

module.exports = router;