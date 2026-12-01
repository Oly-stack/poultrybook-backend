const express = require('express');
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.post('/', authMiddleware, async (req, res) => {
    const { flockId, vaccineName, dueDate, templateId, notes } = req.body;
    //check if the required fields are provided
    if (!flockId || !vaccineName || !dueDate ) {
        return res.status(400).json({ error: 'Missing required fields.' });
    }

    try{
        const vaccination = await prisma.vaccinationSchedule.create({
            data: {
                flockId,
                vaccineName,
                dueDate,
                templateId,
                notes
            }
        });
        res.status(201).json(vaccination);
    } catch (error) {
        console.error('Error creating vaccination:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
});
router.patch('/:id/complete', authMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
        const updatedVaccination = await prisma.vaccinationSchedule.update({
            where: { id: id },
            data: {
                status: "DONE",
                completedDate: new Date(),
            }
        });
        res.json(updatedVaccination);
    } catch (error) {
        console.error('Error updating vaccination:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
})


module.exports = router;