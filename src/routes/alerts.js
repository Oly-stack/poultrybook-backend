const express = require('express');
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');


const router = express.Router();
// Endpoint to fetch alerts for a specific farm
router.get('/:farmId', authMiddleware, async (req, res) => {

    const { farmId } = req.params;

    try {
        const alerts = await prisma.alert.findMany({
            where: { farmId, status: 'OPEN' },
            orderBy: { createdAt: 'desc' },
        });
        res.json(alerts);
    } catch (error) {
        console.error('Error fetching alerts:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }

});

router.patch('/:alertId/acknowledge', authMiddleware, async (req, res) => {
    const { alertId } = req.params;

    //reject a missing or blank action taken with 400
    if (typeof req.body.actionTaken !== 'string' ) {
        return res.status(400).json({ error: 'Action taken must be a string.' });
    }
    if (!req.body.actionTaken || req.body.actionTaken.trim() === '') {
        return res.status(400).json({ error: 'Action taken is required.' });
    };
    //using prisma to update the alert with the provided action taken and set status to ACKNOWLEDGED
    try {
        const updatedAlert = await prisma.alert.update({
            where: { id: alertId },
            data: { status: "ACKNOWLEDGED", actionTaken: req.body.actionTaken }
        });
        res.json(updatedAlert);
    } catch (error) {
        console.error('Error acknowledging alert:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
});

//create alert rule endpoint


router.post('/rules', authMiddleware, async (req, res) => {
    const { farmId, metric, thresholdPercent, windowDays } = req.body;

    if (
        typeof farmId !== 'string' ||
        farmId.trim() === '' ||
        typeof metric !== 'string' ||
        metric.trim() === '' ||
        typeof thresholdPercent !== 'number' ||
        !Number.isFinite(thresholdPercent) ||
        typeof windowDays !== 'number' ||
        !Number.isInteger(windowDays) ||
        windowDays < 1)
     {
        return res.status(400).json({
            error: 'Provide farmId, metric, a valid thresholdPercent, and a positive whole-number windowDays.'
        });
    }

    try {
        const newRule = await prisma.alertRule.create({
            data: {
                farmId,
                metric,
                thresholdPercent,
                windowDays
            }
        });
        return res.status(201).json(newRule);
    } catch (error) {
        console.error('Error creating alert rule:', error);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

module.exports = router;