const express = require("express");
const authenticate = require("../middleware/auth");
const {
  getAllFarms,
  getFarm,
  createFarm,
  updateFarm,
  deleteFarm,
} = require("../controllers/farmsController");

const router = express.Router();

//GET fetch all farms /api/farms
router.get("/", getAllFarms);

// Get one farm /api/farms/:farmId
router.get("/:farmId", getFarm);

//POST create new farm /api/farms
router.post("/", authenticate, createFarm);

//PATCH Update a farm /api/farms/:farmId
router.patch("/:farmId", authenticate, updateFarm);

//DELETE remove a farm /api/farms/:farmId
router.delete("/:farmId", authenticate, deleteFarm);

module.exports = router;
