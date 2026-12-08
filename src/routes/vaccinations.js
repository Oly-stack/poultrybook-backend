const express = require('express');
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

function addDerivedStatus(schedules) {
    const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
    const threeDaysLater = new Date(today);
    threeDaysLater.setUTCDate(threeDaysLater.getUTCDate() + 3);

    return schedules.map((schedule) => {
        const dueDate = new Date(schedule.dueDate);
        let derivedStatus = schedule.status;

        if (schedule.status === 'DONE') {
            derivedStatus = 'DONE';
        } else if (schedule.status === 'SKIPPED') {
            derivedStatus = 'SKIPPED';
        } else if (schedule.status === 'PENDING') {
            if (dueDate < today) {
                derivedStatus = 'OVERDUE';
            } else if (dueDate <= threeDaysLater) {
                derivedStatus = 'UPCOMING';
            } else {
                derivedStatus = 'SCHEDULED';
            }
        }

        return {
            ...schedule,
            derivedStatus,
            dueToday: schedule.status === 'PENDING' && dueDate.getTime() === today.getTime(),
        };
    });
}

router.get('/farm/:farmId', authMiddleware, async (req, res) => {
    const { farmId } = req.params;

    try {
        const schedules = await prisma.vaccinationSchedule.findMany({
            where: { flock: { is: { farmId } } },
            include: { flock: { select: { name: true } } },
            orderBy: { dueDate: 'asc' },
        });
        return res.json(addDerivedStatus(schedules));
    } catch (error) {
        console.error('Error fetching farm vaccination schedules:', error);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

router.get('/flock/:flockId', authMiddleware, async (req, res) => {
    const { flockId } = req.params;

    try {
        const schedules = await prisma.vaccinationSchedule.findMany({
            where: { flockId },
            include: { flock: { select: { name: true } } },
            orderBy: { dueDate: 'asc' },
        });
        return res.json(addDerivedStatus(schedules));
    } catch (error) {
        console.error('Error fetching flock vaccination schedules:', error);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});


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
                dueDate: new Date(dueDate),
                templateId: templateId || null,
                notes: notes || null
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

router.patch('/:id/snooze', authMiddleware, async (req, res) => {
    const { id } = req.params;
    const { newDueDate } = req.body;
   
    if (typeof newDueDate !== 'string') {
        return res.status(400).json({ error: 'Invalid new due date provided.' });
    }

    if (!newDueDate || newDueDate.trim() === '') {
        return res.status(400).json({ error: 'Invalid new due date provided.' });
    }
    
    if (isNaN(new Date(newDueDate).getTime())) {
        return res.status(400).json({ error: 'Invalid new due date provided.' });
    }

    try {
        const updatedVaccination = await prisma.vaccinationSchedule.update({
            where: { 
                id: id
               
            },
            data: {
                dueDate: new Date(newDueDate),
            }
        });
        res.json(updatedVaccination);
    } catch (error) {
        console.error('Error updating vaccination:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
});
module.exports = router;