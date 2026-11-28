const express = require("express");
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
router.post("/", createFarm);

//PATCH Update a farm /api/farms/:farmId
router.patch("/:farmId", updateFarm);

//DELETE remove a farm /api/farms/:farmId
router.delete("/:farmId", deleteFarm);

module.exports = router;
