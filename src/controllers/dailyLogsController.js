const prisma = require("../prisma");

// Create a daily log
async function createLog(req, res) {
  try {
    const { 
      flockId, logDate, eggsGood, eggsCracked, eggsSmall, eggsDirty,
      feedTypeId, feedQuantity, feedUnit, mortalityCount, mortalityCause,
      waterQuantity, waterUnit, medicationNote, clientUuid 
    } = req.body;

    const createdById = req.user.userId;

    if (!flockId || !logDate || !clientUuid) {
      return res.status(400).json({ success: false, message: "flockId, logDate, and clientUuid are required" });
    }

    const log = await prisma.dailyLog.create({
      data: {
        flockId,
        logDate: new Date(logDate),
        eggsGood: parseInt(eggsGood) || 0,
        eggsCracked: parseInt(eggsCracked) || 0,
        eggsSmall: parseInt(eggsSmall) || 0,
        eggsDirty: parseInt(eggsDirty) || 0,
        feedTypeId: feedTypeId || null,
        feedQuantity: parseFloat(feedQuantity) || 0,
        feedUnit: feedUnit || "KG",
        mortalityCount: parseInt(mortalityCount) || 0,
        waterQuantity: parseFloat(waterQuantity) || 0,
        waterUnit: waterUnit || "LITRE",
        medicationNote,
        createdById,
        clientUuid,
        // Automatically create a MortalityRecord if a cause is provided
        ...(mortalityCause && parseInt(mortalityCount) > 0 ? {
          mortalityRecords: {
            create: {
              flockId,
              count: parseInt(mortalityCount),
              cause: mortalityCause
            }
          }
        } : {})
      }
    });

    return res.status(201).json({ success: true, message: "Daily log created", data: log });
  } catch (error) {
    console.error("CREATE DAILY LOG ERROR:", error);
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: "A log for this flock already exists on this date" });
    }
    return res.status(500).json({ success: false, message: "Failed to create daily log" });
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
