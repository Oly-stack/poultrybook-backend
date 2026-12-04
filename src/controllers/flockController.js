const prisma = require("../prisma");

async function createFlock(req, res, next) {
  try {
    const { farmId, birdTypeId, name, quantity, startDate } = req.body;

    // Validate required fields
    if (
      !farmId ||
      !birdTypeId ||
      !name ||
      quantity === undefined ||
      !startDate
    ) {
      return res.status(400).json({
        success: false,
        message:
          "farmId, birdTypeId, name, quantity and startDate are required",
      });
    }

    // Make sure quantity is valid
    if (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive integer",
      });
    }

    // Check that the farm exists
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

    // Check that the bird type exists
    const birdType = await prisma.birdType.findUnique({
      where: {
        id: birdTypeId,
      },
    });

    if (!birdType) {
      return res.status(404).json({
        success: false,
        message: "Bird type not found",
      });
    }

    // Create flock
    const flock = await prisma.flock.create({
      data: {
        farmId,
        birdTypeId,
        name,
        quantity: Number(quantity),
        startDate: new Date(startDate),

        // Business rule:
        status: "ACTIVE",
      },
    });

    return res.status(201).json({
      success: true,
      message: "Flock created successfully",
      data: flock,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create flock",
      error: error.message,
    });
  }
}

async function getAllFlocksPerFarm(req, res) {
  try {
    const { farmId } = req.params;

    // Check that farm exists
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

    //find flocks belonging to the current farm's ID
    const flocks = await prisma.flock.findMany({
      where: {
        farmId,
      },

      include: {
        birdType: true,
      },

      orderBy: {
        startDate: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: flocks.length,
      data: flocks,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch flocks",
      error: error.message,
    });
  }
}

async function updateFlock(req, res) {
  try {
    const { flockId } = req.params;
    const { status } = req.body;

    const allowedStatuses = ["ACTIVE", "SOLD", "CLOSED"];

    // Validate status
    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Status must be ACTIVE, SOLD, or CLOSED",
      });
    }

    // Check that flock exists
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

    // Update status
    const updatedFlock = await prisma.flock.update({
      where: {
        id: flockId,
      },
      data: {
        status,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Flock status updated successfully",
      data: updatedFlock,
    });
  } catch (error) {
    console.error("Update flock status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update flock status",
      error: error.message,
    });
  }
}

// Get a single flock by ID
async function getFlockById(req, res) {
  try {
    const flock = await prisma.flock.findUnique({
      where: { id: req.params.flockId },
      include: { farm: true, birdType: true }
    });
    if (!flock) return res.status(404).json({ success: false, message: "Flock not found" });
    return res.status(200).json({ success: true, data: flock });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

// Full update of a flock (name, pen, quantity)
async function updateFlockDetails(req, res) {
  try {
    const { name, pen, quantity } = req.body;
    const updated = await prisma.flock.update({
      where: { id: req.params.flockId },
      data: {
        ...(name && { name }),
        ...(pen && { pen }),
        ...(quantity && { quantity: parseInt(quantity) }),
      }
    });
    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = { createFlock, getAllFlocksPerFarm, updateFlock, getFlockById, updateFlockDetails };
