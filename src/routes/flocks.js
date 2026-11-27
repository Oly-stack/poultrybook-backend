const express = require("express");

const {
  createFlock,
  getAllFlocksPerFarm,
  updateFlock,
} = require("../controllers/flockController");

const router = express.Router();

// Create a new flock using /api/flocks as endpoint
router.post("/", createFlock);

// Get all flocks belonging to the farm using this endpoint /api/flocks/:farmId
router.get("/:farmId", getAllFlocksPerFarm);

//Update flock status using /api/flocks/:flockId/status as endpoint
router.patch("/:flockId/status", updateFlock);

module.exports = router;
