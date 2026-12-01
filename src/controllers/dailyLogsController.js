const prisma = require("../prisma");
async function createLog(req, res) {
  try {
    const {
      clientUuid,
      flockId,
      logDate,
      eggsGood,
      eggsCracked,
      feedTypeId,
      feedQuantity,
      feedUnit,
      mortalityCount,
      waterQuantity,
      waterUnit,
      waterNote,
      medicationNote,
      notes,
      createdById,
    } = req.body;

    // Validate required fields
    if (!clientUuid || !flockId) {
      return res.status(400).json({
        success: false,
        message: "clientUuid and flockId are required",
      });
    }

    const parsedDate = logDate ? new Date(logDate) : new Date();

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid logDate",
      });
    }

    // Normalize date to UTC midnight.
    // This ensures one log per flock per calendar date.
    parsedDate.setUTCHours(0, 0, 0, 0);

    // Validate integer fields
    const integerFields = {
      eggsGood: eggsGood ?? 0,
      eggsCracked: eggsCracked ?? 0,
      mortalityCount: mortalityCount ?? 0,
    };

    for (const [field, value] of Object.entries(integerFields)) {
      if (!Number.isInteger(value) || value < 0) {
        return res.status(400).json({
          success: false,
          message: `${field} must be a non-negative integer`,
        });
      }
    }

    const decimalFields = {
      feedQuantity: feedQuantity ?? 0,
      waterQuantity: waterQuantity ?? 0,
    };

    for (const [field, value] of Object.entries(decimalFields)) {
      if (
        value === null ||
        value === "" ||
        !Number.isFinite(Number(value)) ||
        Number(value) < 0
      ) {
        return res.status(400).json({
          success: false,
          message: `${field} must be a non-negative number`,
        });
      }
    }

    // Check whether flock exists
    const flock = await prisma.flock.findUnique({
      where: {
        id: flockId,
      },
    });

    if (!flock) {
      return res.status(404).json({
        success: false,
        message: "Flock not found",
      });
    }

    // Check whether user exists
    const user = await prisma.user.findUnique({
      where: {
        id: req.user.userId,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User/creator not found",
      });
    }

    // test if provided feed type exists
    if (feedTypeId) {
      const feedType = await prisma.feedType.findUnique({
        where: {
          id: feedTypeId,
        },
      });

      if (!feedType) {
        return res.status(404).json({
          success: false,
          message: "Feed type not found",
        });
      }
    }

    // Create new daily log
    const dailyLog = await prisma.dailyLog.create({
      data: {
        clientUuid,
        flockId,
        logDate: parsedDate,

        eggsGood: eggsGood ?? 0,
        eggsCracked: eggsCracked ?? 0,

        feedTypeId: feedTypeId || null,
        feedQuantity: String(feedQuantity ?? 0),
        ...(feedUnit !== undefined && { feedUnit }),

        mortalityCount: mortalityCount ?? 0,

        waterQuantity: String(waterQuantity ?? 0),
        ...(waterUnit !== undefined && { waterUnit }),

        waterNote: waterNote ?? null,
        medicationNote: medicationNote ?? null,
        notes: notes ?? null,

        createdById: req.user.userId,
      },
      include: {
        flock: true,
        feedType: true,
        createdBy: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Daily log created successfully",
      data: dailyLog,
    });
  } catch (error) {
    console.error("Create daily log error:", error);
    // Handle duplicate daily log or client UUID
    if (error.code === "P2002") {
      const target = error.meta?.target || [];

      if (target.includes("clientUuid")) {
        return res.status(409).json({
          success: false,
          message: "This clientUuid has already been used",
        });
      }

      return res.status(409).json({
        success: false,
        message: "A daily log already exists for this flock on this date",
      });
    }

    // Handle foreign key constraint errors
    if (error.code === "P2003") {
      return res.status(400).json({
        success: false,
        message: "One of the referenced records does not exist",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Failed to create daily log",
    });
  }
}

async function getFlockDailyLogs(req, res) {
  try {
    const { flockId } = req.params;

    // Check whether flock exists
    const flock = await prisma.flock.findUnique({
      where: {
        id: flockId,
      },
    });

    if (!flock) {
      return res.status(404).json({
        success: false,
        message: "Flock not found",
      });
    }

    // Fetch all daily logs
    const dailyLogs = await prisma.dailyLog.findMany({
      where: {
        flockId,
      },
      include: {
        feedType: true,
        createdBy: true,
        mortalityRecords: true,
      },
      orderBy: {
        logDate: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: dailyLogs.length,
      data: dailyLogs,
    });
  } catch (error) {
    console.error("Get daily logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch daily logs",
    });
  }
}

module.exports = { createLog, getFlockDailyLogs };
