const express = require('express');
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');
const {AdjustmentType} = require('@prisma/client');

const router = express.Router();


router.post('/', authMiddleware, async (req, res) => {
    const { flockId, type, quantity, adjustmentDate, note } = req.body;

    //validation that these params were provided before creating the record
    if (!flockId || !type || quantity === undefined || !adjustmentDate) {
        return res.status(400).json({ error: 'Missing required fields.' });
    }

    if (!Object.values(AdjustmentType).includes(type)) {
        return res.status(400).json({ error: 'Invalid adjustment type.' });
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ error: 'Quantity must be a positive whole number.' });
    }

    try {
        const newAdjustment = await prisma.flockAdjustment.create({
            data: {
                flockId,
                type,
                quantity,
                adjustmentDate,
                note,
                createdById: req.user.userId, // Assuming authMiddleware adds user info to req
            }
        });
        res.status(201).json(newAdjustment);
    } catch (error) {
        console.error("ADJUSTMENT ERROR:", error);
        res.status(500).json({ error: 'Server error during adjustment creation.' });
    }
});

//a handler to show a history endpoints for a specific flock. 
router.get('/:flockId', authMiddleware, async (req, res) => {
  const { flockId } = req.params;
  try{
    const adjustments = await prisma.flockAdjustment.findMany({
  where: { flockId },
});
return res.json(adjustments);

  }catch (error) {
    console.error("ADJUSTMENT ERROR:", error);
    res.status(500).json({ error: 'Server error during adjustment retrieval.' });
  }
});


module.exports = router;