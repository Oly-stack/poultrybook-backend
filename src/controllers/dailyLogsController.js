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
    const { from, to } = req.query;

    const where = { flockId };
    if (from || to) {
      where.logDate = {};
      if (from) where.logDate.gte = new Date(from);
      if (to) where.logDate.lte = new Date(to);
    }

    const dailyLogs = await prisma.dailyLog.findMany({
      where,
      include: { feedType: true, createdBy: { select: { id: true, name: true } }, mortalityRecords: true },
      orderBy: { logDate: "desc" },
    });

    res.json({ success: true, count: dailyLogs.length, data: dailyLogs });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch logs" });

    return res.status(500).json({
      success: false,
      message: "Failed to fetch daily logs",
    });
  }
}

async function updateLog(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const role = req.user.role;

    const log = await prisma.dailyLog.findUnique({ where: { id } });
    if (!log) return res.status(404).json({ success: false, message: "Log not found" });

    // Attendants can only edit their own logs within 24 hours
    if (role !== "OWNER") {
      if (log.createdById !== userId) {
        return res.status(403).json({ success: false, message: "You can only edit your own logs." });
      }
      const ageMs = Date.now() - new Date(log.createdAt).getTime();
      if (ageMs > 24 * 60 * 60 * 1000) {
        return res.status(403).json({ success: false, message: "Logs can only be edited within 24 hours." });
      }
    }

    const { eggsGood, eggsCracked, eggsSmall, eggsDirty, feedQuantity, mortalityCount, waterQuantity, notes } = req.body;

    const updated = await prisma.dailyLog.update({
      where: { id },
      data: {
        ...(eggsGood !== undefined && { eggsGood: parseInt(eggsGood) }),
        ...(eggsCracked !== undefined && { eggsCracked: parseInt(eggsCracked) }),
        ...(eggsSmall !== undefined && { eggsSmall: parseInt(eggsSmall) }),
        ...(eggsDirty !== undefined && { eggsDirty: parseInt(eggsDirty) }),
        ...(feedQuantity !== undefined && { feedQuantity: parseFloat(feedQuantity) }),
        ...(mortalityCount !== undefined && { mortalityCount: parseInt(mortalityCount) }),
        ...(waterQuantity !== undefined && { waterQuantity: parseFloat(waterQuantity) }),
        ...(notes !== undefined && { notes }),
      },
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    console.error("UPDATE LOG ERROR:", error);
    res.status(500).json({ success: false, message: "Failed to update log" });
  }
}

module.exports = { createLog, getFlockDailyLogs, updateLog };

