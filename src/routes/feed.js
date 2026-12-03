const express = require("express");
const prisma = require("../prisma");
const authMiddleware = require("../middleware/auth");
const requireRole = require("../middleware/rbac"); // <-- Added import

const router = express.Router();

// Create Feed Type
router.post("/types", authMiddleware, requireRole(["OWNER"]), async (req, res) => {
  try {
    const { farmId, name, defaultUnit, bagWeightKg } = req.body;

    const feedType = await prisma.feedType.create({
      data: {
        farmId,
        name,
        defaultUnit,
        bagWeightKg,
      },
    });

    res.status(201).json({
      message: "Feed type created successfully",
      feedType,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create feed type",
      error: error.message,
    });
  }
});

// Get Feed Types for a Farm
router.get("/types/:farmId", authMiddleware, requireRole(["OWNER"]), async (req, res) => {
  try {
    const { farmId } = req.params;

    const feedTypes = await prisma.feedType.findMany({
      where: { farmId },
    });

    res.status(200).json(feedTypes);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch feed types",
      error: error.message,
    });
  }
});

// Record Feed Purchase
router.post("/stock", authMiddleware, requireRole(["OWNER"]), async (req, res) => {
  try {
    const {
      farmId,
      feedTypeId,
      quantity,
      unit,
      cost,
      receivedDate,
    } = req.body;

    const feedStock = await prisma.feedStock.create({
      data: {
        farmId,
        feedTypeId,
        quantity,
        unit,
        cost,
        receivedDate: receivedDate
          ? new Date(receivedDate)
          : undefined, createdById: req.user.userId,
      },
    });

    res.status(201).json({
      message: "Feed purchase recorded successfully",
      feedStock,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to record feed purchase",
      error: error.message,
    });
  }
});

// Get Feed Purchase History
router.get("/stock/:farmId", authMiddleware, requireRole(["OWNER"]), async (req, res) => {
  try {
    const { farmId } = req.params;

    const feedStocks = await prisma.feedStock.findMany({
      where: { farmId },
      include: {
        feedType: true,
      },
      orderBy: {
        receivedDate: "desc",
      },
    });

    res.status(200).json(feedStocks);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch feed purchase history",
      error: error.message,
    });
  }
});

module.exports = router;