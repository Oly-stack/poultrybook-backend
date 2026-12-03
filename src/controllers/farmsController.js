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
    const [
      totalFlocks,
      sales,
      expenses,
      activeFlocks,
    ] = await Promise.all([

      // Count active flocks
      prisma.flock.count({
        where: {
          farmId,
          status: "ACTIVE",
        },
      }),

      // Calculate total income
      prisma.sale.aggregate({
        where: {
          farmId,
        },
        _sum: {
          amount: true,
        },
      }),

      // Calculate total expenses
      prisma.expense.aggregate({
        where: {
          farmId,
        },
        _sum: {
          amount: true,
        },
      }),

      // Fetch active flocks and their records
      prisma.flock.findMany({
        where: {
          farmId,
          status: "ACTIVE",
        },
        include: {
          dailyLogs: true,
          adjustments: true,
        },
      }),
    ]);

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
        0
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
          totalFlocks,
          totalLiveBirds,
          totalIncome: Number(sales._sum.amount || 0),
          totalExpenses: Number(expenses._sum.amount || 0),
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
    const { ownerId, name, location } = req.body;

    if (!ownerId || !name || !location) {
      return res.status(400).json({
        success: false,
        message: "ownerId, name and location are required",
      });
    }

    // Check that owner exists
    const owner = await prisma.user.findUnique({
      where: {
        id: ownerId,
      },
    });

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: "owner not found",
      });
    }

    // Create farm
    const farm = await prisma.farm.create({
      data: {
        ownerId,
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

module.exports = { getAllFarms, getFarm, getFarmSummary, createFarm, updateFarm, deleteFarm };
