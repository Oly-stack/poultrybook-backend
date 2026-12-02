const express = require("express");
const prisma = require("../prisma");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// Get Flock Metrics
router.get("/:flockId", authMiddleware, async (req, res) => {
  try {
    const { flockId } = req.params;

    // Standardise dates to YYYY-MM-DD
const getDateKey = (date) => {
  return new Date(date).toISOString().slice(0, 10);
};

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

        
    // Create chronological event timeline
    const timeline = new Map();

    const getOrCreateDay = (date) => {
    const dateKey = getDateKey(date);

    if (!timeline.has(dateKey)) {
    timeline.set(dateKey, {
      deaths: 0,
      additions: 0,
      sold: 0,
      transferredOut: 0,
      eggsProduced: 0,
      hasDailyLog: false,
    });
  }

  return timeline.get(dateKey);
};

// Add daily log events
flock.dailyLogs.forEach((log) => {
  const day = getOrCreateDay(log.logDate);

  day.deaths += log.mortalityCount;
  day.eggsProduced += log.eggsGood;
  day.hasDailyLog = true;
});



// Add flock adjustment events
flock.adjustments.forEach((adjustment) => {
  const day = getOrCreateDay(adjustment.adjustmentDate);

  if (adjustment.type === "ADDITION") {
    day.additions += adjustment.quantity;
  }

  if (adjustment.type === "SOLD") {
    day.sold += adjustment.quantity;
  }

  if (adjustment.type === "TRANSFER_OUT") {
    day.transferredOut += adjustment.quantity;
  }
});


// Process events chronologically
let runningBirdCount = startingQuantity;

const dailyProduction = [];

const sortedDates = Array.from(timeline.keys()).sort();

sortedDates.forEach((date) => {
  const day = timeline.get(date);

  // Update the flock population
  runningBirdCount += day.additions;
  runningBirdCount -= day.deaths;
  runningBirdCount -= day.sold;
  runningBirdCount -= day.transferredOut;

  // Generate production metrics only for dates with daily logs
  if (day.hasDailyLog) {
    const dailyHDP =
      flock.birdType.code === "LAYERS" && runningBirdCount > 0
        ? (day.eggsProduced / runningBirdCount) * 100
        : null;

    dailyProduction.push({
      date,
      liveBirds: runningBirdCount,
      eggsProduced: day.eggsProduced,
      henDayProductionPercentage:
        dailyHDP !== null ? Number(dailyHDP.toFixed(2)) : null,
    });
  }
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