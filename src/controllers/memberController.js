const prisma = require("../prisma");

const VALID_ROLES = ["OWNER", "ATTENDANT"];

// Add an attendant to a farm POST /api/v1/farms/:farmId/members
const createMember = async function (req, res, next) {
  try {
    const { farmId } = req.params;
    const { userId, roleOnFarm = "ATTENDANT" } = req.body;

    // Validate required fields
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId is required",
      });
    }

    // Only allow these roles when adding a member
    if (!["ATTENDANT", "OWNER"].includes(roleOnFarm)) {
      return res.status(400).json({
        success: false,
        message: "roleOnFarm must be ATTENDANT or OWNER",
      });
    }

    // Check that the farm exists
    const farm = await prisma.farm.findUnique({
      where: { id: farmId },
    });

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm not found",
      });
    }

    // Check that the user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check if user is already a member
    const existingMember = await prisma.farmMember.findUnique({
      where: {
        farmId_userId: {
          farmId,
          userId,
        },
      },
    });

    //throw error if member user already exist on target farm
    if (existingMember) {
      return res.status(409).json({
        success: false,
        message: "User is already a member of this farm",
      });
    }

    //tx also known as transaction client was provided to us by prisma
    const member = await prisma.$transaction(async (tx) => {
      // If adding this user as OWNER, update farm ownership
      if (roleOnFarm === "OWNER") {
        const existingOwner = await tx.farmMember.findFirst({
          where: {
            farmId,
            roleOnFarm: "OWNER",
          },
        });

        if (existingOwner) {
          await tx.farmMember.update({
            where: { id: existingOwner.id },
            data: { roleOnFarm: "ATTENDANT" },
          });
        }

        await tx.farm.update({
          where: { id: farmId },
          data: { ownerId: userId },
        });
      }
      //create new farm member user
      return tx.farmMember.create({
        data: {
          farmId,
          userId,
          roleOnFarm,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
    });
    //send success response and new member user
    return res.status(201).json({
      success: true,
      message: "Member added to farm successfully",
      data: member,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to add member to farm",
    });
  }
};

// List all members of a farm GET /api/v1/farms/:farmId/members
const getMembers = async function (req, res, next) {
  try {
    //get farm ID from the url's query string
    const { farmId } = req.params;

    //find farm
    const farm = await prisma.farm.findUnique({
      where: { id: farmId },
      select: { id: true },
    });

    //throw error if there's no farm
    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm not found",
      });
    }

    //fetch all members belonging to this farm and sort by desc
    const members = await prisma.farmMember.findMany({
      where: { farmId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    //send member users data to the frontend
    return res.status(200).json({
      success: true,
      results: members.length,
      data: members,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch farm members",
    });
  }
};

// Update member role  PATCH /api/v1/members/:memberId
const modifyMembers = async function (req, res, next) {
  try {
    //get member user ID and current role before modification
    const { memberId } = req.params;
    const { roleOnFarm } = req.body;

    //Throw error response if role isn't member or owner
    if (!VALID_ROLES.includes(roleOnFarm)) {
      return res.status(400).json({
        success: false,
        message: "roleOnFarm must be OWNER or ATTENDANT",
      });
    }

    //find member
    const member = await prisma.farmMember.findUnique({
      where: { id: memberId },
      include: {
        farm: true,
      },
    });

    //throw error if farm member doesn't exits or isn't found
    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Farm member not found",
      });
    }

    const updatedMember = await prisma.$transaction(async (tx) => {
      // Promote member to OWNER
      if (roleOnFarm === "OWNER") {
        // Find the existing owner membership, if present
        const existingOwner = await tx.farmMember.findFirst({
          where: {
            farmId: member.farmId,
            roleOnFarm: "OWNER",
            id: { not: memberId },
          },
        });

        // Demote the previous owner membership
        if (existingOwner) {
          await tx.farmMember.update({
            where: { id: existingOwner.id },
            data: { roleOnFarm: "ATTENDANT" },
          });
        }

        // Update the farm's actual owner
        await tx.farm.update({
          where: { id: member.farmId },
          data: {
            ownerId: member.userId,
          },
        });
      }

      // Prevent demoting the current farm owner when there isn't a replacement
      if (roleOnFarm === "ATTENDANT" && member.farm.ownerId === member.userId) {
        throw new Error(
          "Transfer farm ownership before demoting the current owner",
        );
      }

      return tx.farmMember.update({
        where: { id: memberId },
        data: {
          roleOnFarm,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: "Member role updated successfully",
      data: updatedMember,
    });
  } catch (error) {
    console.error("Update member role error:", error);

    if (
      error.message ===
      "Transfer farm ownership before demoting the current owner"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update member role",
    });
  }
};

// Remove a member from a farm DELETE /api/v1/members/:memberId
const deleteMember = async function (req, res, next) {
  try {
    const { memberId } = req.params;

    const member = await prisma.farmMember.findUnique({
      where: { id: memberId },
      include: {
        farm: true,
      },
    });

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Farm member not found",
      });
    }

    if (member.farm.ownerId === member.userId) {
      return res.status(400).json({
        success: false,
        message: "Transfer farm ownership before removing this member",
      });
    }

    await prisma.farmMember.delete({
      where: { id: memberId },
    });

    return res.status(200).json({
      success: true,
      message: "Member removed successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to remove farm member",
    });
  }
};

module.exports = { createMember, getMembers, modifyMembers, deleteMember };
