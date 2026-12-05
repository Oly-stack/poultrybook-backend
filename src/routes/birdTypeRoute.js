const express = require("express");
const birdTypeController = require("../controllers/birdTypeController");

const router = express.Router();
router.get("/", birdTypeController);

module.exports = router;
