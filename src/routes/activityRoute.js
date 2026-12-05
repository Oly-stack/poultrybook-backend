const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/auth");
const requireRole = require("../middleware/rbac"); 
const { getFarmActivities } = require("../controllers/activityController"); 

router.get(
  "/:farmId/activity", 
  authenticate,
  requireRole(["OWNER"]), 
  getFarmActivities,
);

module.exports = router;