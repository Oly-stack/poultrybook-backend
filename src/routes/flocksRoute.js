const express = require("express");
const authenticate = require("../middleware/auth");
const {
  createFlock,
  getAllFlocksPerFarm,
  updateFlock,
  getFlockById,
  updateFlockDetails
} = require("../controllers/flockController");

const router = express.Router();

// Get all flocks belonging to the farm using this endpoint /api/flocks/:farmId
router.get("/farm/:farmId", authenticate, getAllFlocksPerFarm); 
router.get("/:flockId", authenticate, getFlockById);

//get a flock belonging to a particulr farm

// Create a new flock using /api/flocks as endpoint
router.post("/", authenticate, createFlock);

//Update flock status using /api/flocks/:flockId/status as endpoint
router.patch("/:flockId/status", authenticate, updateFlock);
router.patch("/:flockId", authenticate, updateFlockDetails);

module.exports = router;
