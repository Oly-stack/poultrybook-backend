const express = require("express");

const {
  createFlock,
  getAllFlocksPerFarm,
  updateFlock,
} = require("../controllers/flockController");

const router = express.Router();

// Get all flocks belonging to the farm using this endpoint /api/flocks/:farmId
router.get("/:farmId", getAllFlocksPerFarm);

//get a flock belonging to a particulr farm

// Create a new flock using /api/flocks as endpoint
router.post("/", createFlock);

//Update flock status using /api/flocks/:flockId/status as endpoint
router.patch("/:flockId/status", updateFlock);

//Delete flock

module.exports = router;
