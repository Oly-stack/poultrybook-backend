const express = require("express");
const authenticate = require("../middleware/auth");
const { getReport } = require("../controllers/reportsController");

const router = express.Router();

router.get("/export/:flockId", authenticate, getReport); 

module.exports = router;