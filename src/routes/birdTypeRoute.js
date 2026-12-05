const express = require("express");
const { getBirdType } = require("../controllers/birdTypeController");

const router = express.Router();

router.get("/", getBirdType);

module.exports = router;