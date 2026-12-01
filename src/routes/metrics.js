const express = require("express");
const prisma = require("../prisma");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// Get Flock Metrics
router.get("/:flockId", authMiddleware, async (req, res) => {
  try {
    const { flockId } = req.params;

    // Fetch flock, daily logs and adjustments
    const flock = await prisma.flock.findUnique({
      where: { id: flockId },
      include: {
        birdType: true,
        dailyLogs: {
          include: {
            feedType: true,
          },
        },
        adjustments: true,
      },
    });

    // Check if flock exists
    if (!flock) {
      return res.status(404).json({
        message: "Flock not found",
      });
    }

    // Starting bird quantity
    const startingQuantity = flock.quantity;

    // Calculate total additions
    const totalAdditions = flock.adjustments
      .filter((adjustment) => adjustment.type === "ADDITION")
      .reduce((total, adjustment) => total + adjustment.quantity, 0);

    // Calculate total birds sold
    const totalSold = flock.adjustments
      .filter((adjustment) => adjustment.type === "SOLD")
      .reduce((total, adjustment) => total + adjustment.quantity, 0);

      // Calculate total birds transferred out
    const totalTransferredOut = flock.adjustments
    .filter((adjustment) => adjustment.type === "TRANSFER_OUT")
    .reduce((total, adjustment) => total + adjustment.quantity, 0);

    // Calculate total deaths
    const totalDeaths = flock.dailyLogs.reduce(
      (total, log) => total + log.mortalityCount,
      0
    );

    // Calculate total eggs
    const totalEggs = flock.dailyLogs.reduce(
      (total, log) => total + log.eggsGood,
      0
    );

    // Calculate total feed consumed (convert BAG to KG)
const totalFeedConsumed = flock.dailyLogs.reduce((total, log) => {
  const quantity = Number(log.feedQuantity);

  if (log.feedUnit === "KG") {
    return total + quantity;
  }

  if (log.feedUnit === "BAG") {
    const bagWeight = Number(log.feedType?.bagWeightKg || 0);
    return total + quantity * bagWeight;
  }

  return total;
}, 0);

    // Calculate current live birds
    const currentLiveBirds =
    startingQuantity +
    totalAdditions -
    totalDeaths -
    totalSold -
    totalTransferredOut;

    // Calculate cumulative mortality percentage
    const cumulativeMortalityPercentage =
      startingQuantity > 0
        ? (totalDeaths / startingQuantity) * 100
        : 0;

    // Calculate Hen-Day Production (Layers only)
    const henDayProductionPercentage =
      flock.birdType.code === "LAYERS" && currentLiveBirds > 0
        ? (totalEggs / currentLiveBirds) * 100
        : null;

      // Calculate daily Hen-Day Production (Layers only)
let runningBirdCount = startingQuantity;

const dailyProduction = flock.dailyLogs
  .sort((a, b) => new Date(a.logDate) - new Date(b.logDate))
  .map((log) => {
    const logDate = new Date(log.logDate);

    // Apply adjustments recorded on or before this log date
    const relevantAdjustments = flock.adjustments.filter(
      (adjustment) =>
        new Date(adjustment.adjustmentDate) <= logDate
    );

    const totalAdditionsByDate = relevantAdjustments
      .filter((adjustment) => adjustment.type === "ADDITION")
      .reduce((total, adjustment) => total + adjustment.quantity, 0);

    const totalSoldByDate = relevantAdjustments
      .filter((adjustment) => adjustment.type === "SOLD")
      .reduce((total, adjustment) => total + adjustment.quantity, 0);

    const totalTransferredByDate = relevantAdjustments
      .filter((adjustment) => adjustment.type === "TRANSFER_OUT")
      .reduce((total, adjustment) => total + adjustment.quantity, 0);

    const totalDeathsByDate = flock.dailyLogs
      .filter((dailyLog) => new Date(dailyLog.logDate) <= logDate)
      .reduce((total, dailyLog) => total + dailyLog.mortalityCount, 0);

    runningBirdCount =
      startingQuantity +
      totalAdditionsByDate -
      totalDeathsByDate -
      totalSoldByDate -
      totalTransferredByDate;

    const dailyHDP =
      flock.birdType.code === "LAYERS" && runningBirdCount > 0
        ? (log.eggsGood / runningBirdCount) * 100
        : null;

    return {
      date: log.logDate,
      liveBirds: runningBirdCount,
      eggsProduced: log.eggsGood,
      henDayProductionPercentage:
        dailyHDP !== null ? Number(dailyHDP.toFixed(2)) : null,
    };
  });  

    // Return metrics
    res.status(200).json({
      flockId: flock.id,
      flockName: flock.name,
      birdType: flock.birdType.name,
      startingQuantity,
      totalAdditions,
      totalDeaths,
      totalSold,
      totalTransferredOut,
      currentLiveBirds,
      cumulativeMortalityPercentage: Number(
      cumulativeMortalityPercentage.toFixed(2)
      ),
      totalEggs,
      henDayProductionPercentage:
        henDayProductionPercentage !== null
          ? Number(henDayProductionPercentage.toFixed(2))
          : null,
      dailyProduction,
      totalFeedConsumed,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to calculate flock metrics",
      error: error.message,
    });
  }
});

module.exports = router;