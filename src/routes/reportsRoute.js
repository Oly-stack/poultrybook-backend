const express = require("express");
const authenticate = require("../middleware/auth");
const reportRoute = require("../controllers/reportsController");

const router = express.Router();

router.get("/export/:flockId", authenticate, reportRoute);

module.exports = router;
