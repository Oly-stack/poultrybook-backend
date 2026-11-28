const prisma = require("../prisma");

async function getAllFarms(req, res, next) {
  try {
    const farms = await prisma.farm.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: farms.length,
      data: farms,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch farms",
    });
  }
}

async function getFarm(req, res, next) {
  try {
    const { farmId } = req.params;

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

    return res.status(200).json({
      success: true,
      data: farm,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch farm",
    });
  }
}

async function createFarm(req, res, next) {
  try {
    const { ownerId, name, location } = req.body;

    if (!ownerId || !name || !location) {
      return res.status(400).json({
        success: false,
        message: "ownerId, name and location are required",
      });
    }

    // Check that owner exists
    const owner = await prisma.user.findUnique({
      where: {
        id: ownerId,
      },
    });

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: "owner not found",
      });
    }

    // Create farm
    const farm = await prisma.farm.create({
      data: {
        ownerId,
        name,
        location,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Farm created successfully",
      data: farm,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create farm",
    });
  }
}

async function updateFarm(req, res, next) {
  try {
    const { farmId } = req.params;
    const { name, location } = req.body;

    // Check farm exists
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

    // validate required fields
    if (!name && !location) {
      return res.status(400).json({
        success: false,
        message: "Provide name or location to update",
      });
    }

    const updatedFarm = await prisma.farm.update({
      where: {
        id: farmId,
      },
      data: {
        ...(name !== undefined && { name }),
        ...(location !== undefined && { location }),
      },
    });

    return res.status(200).json({
      success: true,
      message: "Farm updated successfully",
      data: updatedFarm,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update farm",
    });
  }
}

async function deleteFarm(req, res, next) {
  try {
    const { farmId } = req.params;

    // Check farm exists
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

    await prisma.farm.delete({
      where: {
        id: farmId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Farm deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete farm",
    });
  }
}

module.exports = { getAllFarms, getFarm, createFarm, updateFarm, deleteFarm };
