const express = require("express");
const router = express.Router();
const prisma = require("../prisma");
const authMiddleware = require("../middleware/auth");

router.post("/batch", authMiddleware, async (req, res) => {
  try {
    const { client_id, batch_id, entries } = req.body;
    const userId = req.user.userId; // Extracted from the JWT token

    if (!entries || !Array.isArray(entries)) {
      return res
        .status(400)
        .json({ error: "Invalid batch format. 'entries' array is required." });
    }

    const results = [];

    // Loop through each entry sent by the mobile app
    for (const entry of entries) {
      // 1. We only support daily_logs for now
      if (entry.entity !== "daily_log") {
        results.push({
          client_uuid: entry.client_uuid,
          status: "error",
          error_code: "UNSUPPORTED_ENTITY",
          error_message: "Only daily_log is supported in v1",
        });
        continue;
      }

      // 2. IDEMPOTENCY CHECK: Has this exact log already been synced?
      const existingLog = await prisma.dailyLog.findUnique({
        where: { clientUuid: entry.client_uuid },
      });

      if (existingLog) {
        // The phone already sent this, but maybe the network dropped the response.
        // We return success so the phone knows it's safe.
        results.push({
          client_uuid: entry.client_uuid,
          status: "success",
          server_id: existingLog.id,
          server_version: null,
        });
        continue;
      }

      // 3. TRY TO SAVE TO DATABASE
      try {
        const newLog = await prisma.dailyLog.create({
          data: {
            flockId: entry.payload.flock_id,
            logDate: new Date(entry.payload.log_date),
            eggsGood: entry.payload.eggs_good || 0,
            eggsCracked: entry.payload.eggs_cracked || 0,
            eggsSmall: entry.payload.eggs_small || 0,
            eggsDirty: entry.payload.eggs_dirty || 0,
            feedQuantity: entry.payload.feed_quantity || 0,
            feedUnit: entry.payload.feed_unit || "KG",
            mortalityCount: entry.payload.mortality_count || 0,
            waterQuantity: entry.payload.water_quantity || 0,
            waterUnit: entry.payload.water_unit || "LITRE",
            medicationNote: entry.payload.medication_note || null,
            notes: entry.payload.notes || null,
            createdById: userId,
            clientUuid: entry.client_uuid,
            ...(entry.payload.mortality_cause &&
            parseInt(entry.payload.mortality_count) > 0
              ? {
                  mortalityRecords: {
                    create: {
                      flockId: entry.payload.flock_id,
                      count: parseInt(entry.payload.mortality_count),
                      cause: entry.payload.mortality_cause,
                    },
                  },
                }
              : {}),
          },
        });

        results.push({
          client_uuid: entry.client_uuid,
          status: "success",
          server_id: newLog.id,
          server_version: null,
        });
      } catch (dbError) {
        // 4. CONFLICT CHECK: Did someone else already log for this flock on this date?
        if (dbError.code === "P2002") {
          // Fetch the log that is already there so the mobile app can see it
          const conflictLog = await prisma.dailyLog.findUnique({
            where: {
              flockId_logDate: {
                flockId: entry.payload.flock_id,
                logDate: new Date(entry.payload.log_date),
              },
            },
          });

          results.push({
            client_uuid: entry.client_uuid,
            status: "conflict",
            server_id: conflictLog.id,
            server_version: conflictLog, // Mobile uses this to overwrite its local data
          });
        } else {
          // Some other database error
          results.push({
            client_uuid: entry.client_uuid,
            status: "error",
            error_code: "DB_ERROR",
            error_message: dbError.message,
          });
        }
      }
    }

    // 5. Log the sync action in the SyncLog table (for debugging/analytics)
    try {
      await prisma.syncLog.create({
        data: {
          clientId: client_id || "unknown_device",
          batchId: batch_id,
          entity: "daily_log_batch",
          entityUuid: batch_id, // using batch id as entity uuid
          status: "SYNCED",
        },
      });
    } catch (logError) {
      console.error("Failed to write sync log:", logError.message);
      // We don't crash the whole sync if the log fails
    }

    // 6. Send the results back to the mobile app
    return res.status(200).json({
      batch_id: batch_id,
      results: results,
    });
  } catch (error) {
    console.error("SYNC ERROR:", error);
    return res.status(500).json({ error: "Server error during sync" });
  }
});

module.exports = router;
