const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');

// POST /api/sync/batch
router.post('/batch', authMiddleware, async (req, res) => {
  try {
    const { batch_id, entries } = req.body;

    if (!entries || !Array.isArray(entries)) {
      return res.status(400).json({ error: 'Invalid batch format' });
    }

    // THIS IS THE STUB. We are just returning a fake success for now.
    const results = entries.map((entry) => {
      return {
        client_uuid: entry.client_uuid,
        status: "success",
        server_id: "11111111-1111-1111-1111-111111111111", // Fake DB id
        server_version: null
      };
    });

    res.status(200).json({
      batch_id: batch_id,
      results: results
    });

  } catch (error) {
    console.error("SYNC ERROR:", error);
    res.status(500).json({ error: 'Server error during sync' });
  }
});

module.exports = router;