const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/auth");
const authorise = require("../middleware/rbac");
const getFarmActivities = require("../controllers/activityController");

router.get(
  "/farms/:farmId/activity",
  authenticate,
  authorise(["OWNER"]),
  getFarmActivities,
);

module.exports = router;
