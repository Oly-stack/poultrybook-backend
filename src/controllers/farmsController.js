const prisma = require("../prisma");

async function getAllFarms(req, res, next) {
  try {
    const farms = await prisma.farm.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: farms.length,
      data: farms,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch farms",
    });
  }
}

async function getFarm(req, res, next) {
  try {
    const { farmId } = req.params;

    const farm = await prisma.farm.findUnique({
      where: {
        id: farmId,
      },
    });

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: farm,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch farm",
    });
  }
}

// Get Farm Dashboard Summary
async function getFarmSummary(req, res, next) {
  try {
    const { farmId } = req.params;

    // Check if farm exists
    const farm = await prisma.farm.findUnique({
      where: {
        id: farmId,
      },
    });

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm not found",
      });
    }

    // Fetch dashboard statistics
    const [totalFlocks, sales, expenses, activeFlocks, mortalityRule] =
      await Promise.all([
        prisma.flock.count({
          where: { farmId, status: "ACTIVE" },
        }),

        prisma.sale.aggregate({
          where: { farmId },
          _sum: { amount: true },
        }),

        prisma.expense.aggregate({
          where: { farmId },
          _sum: { amount: true },
        }),

        prisma.flock.findMany({
          where: { farmId, status: "ACTIVE" },
          include: {
            dailyLogs: true,
            adjustments: true,
          },
        }),

        prisma.alertRule.findFirst({
          where: {
            farmId,
            metric: {
              contains: "mortality",
              mode: "insensitive",
            },
          },
        }),
      ]);

    const mortalityAlertThreshold = mortalityRule
      ? Number(mortalityRule.thresholdPercent)
      : 5;

    // Calculate current live birds across active flocks
    const totalLiveBirds = activeFlocks.reduce((farmTotal, flock) => {
      const totalAdditions = flock.adjustments
        .filter((adjustment) => adjustment.type === "ADDITION")
        .reduce((total, adjustment) => total + adjustment.quantity, 0);

      const totalSold = flock.adjustments
        .filter((adjustment) => adjustment.type === "SOLD")
        .reduce((total, adjustment) => total + adjustment.quantity, 0);

      const totalTransferredOut = flock.adjustments
        .filter((adjustment) => adjustment.type === "TRANSFER_OUT")
        .reduce((total, adjustment) => total + adjustment.quantity, 0);

      const totalDeaths = flock.dailyLogs.reduce(
        (total, log) => total + log.mortalityCount,
        0,
      );

      const currentLiveBirds =
        flock.quantity +
        totalAdditions -
        totalDeaths -
        totalSold -
        totalTransferredOut;

      return farmTotal + currentLiveBirds;
    }, 0);

    // Return dashboard summary
    return res.status(200).json({
      success: true,
      data: {
        farm: {
          id: farm.id,
          name: farm.name,
          location: farm.location,
        },
        summary: {
          activeFlocks: totalFlocks,
          totalLiveBirds,
          totalIncome: Number(sales._sum.amount || 0),
          totalExpenses: Number(expenses._sum.amount || 0),
          feedStockRemaining: null,
          mortalityAlertThreshold,
        },
      },
    });
  } catch (error) {
    console.error("FARM SUMMARY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch farm dashboard summary",
      error: error.message,
    });
  }
}

async function createFarm(req, res, next) {
  try {
    const { name, location } = req.body;

    // Only validate name and location
    if (!name || !location) {
      return res.status(400).json({
        success: false,
        message: "Name and location are required",
      });
    }

    // Create farm using the logged-in user's ID from the token
    const farm = await prisma.farm.create({
      data: {
        ownerId: req.user.userId, 
        name,
        location,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Farm created successfully",
      data: farm,
    });
  } catch (error) {
    console.error("CREATE FARM ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create farm",
    });
  }
}

async function updateFarm(req, res, next) {
  try {
    const { farmId } = req.params;
    const { name, location } = req.body;

    // Check farm exists
    const farm = await prisma.farm.findUnique({
      where: {
        id: farmId,
      },
    });

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm not found",
      });
    }

    // validate required fields
    if (!name && !location) {
      return res.status(400).json({
        success: false,
        message: "Provide name or location to update",
      });
    }

    const updatedFarm = await prisma.farm.update({
      where: {
        id: farmId,
      },
      data: {
        ...(name !== undefined && { name }),
        ...(location !== undefined && { location }),
      },
    });

    return res.status(200).json({
      success: true,
      message: "Farm updated successfully",
      data: updatedFarm,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update farm",
    });
  }
}

async function deleteFarm(req, res, next) {
  try {
    const { farmId } = req.params;

    // Check farm exists
    const farm = await prisma.farm.findUnique({
      where: {
        id: farmId,
      },
    });

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm not found",
      });
    }

    await prisma.farm.delete({
      where: {
        id: farmId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Farm deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete farm",
    });
  }
}

module.exports = {
  getAllFarms,
  getFarm,
  getFarmSummary,
  createFarm,
  updateFarm,
  deleteFarm,
};
