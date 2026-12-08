const prisma = require("../prisma");

const VALID_ROLES = ["OWNER", "ATTENDANT"];

// Add an attendant to a farm POST /api/v1/farms/:farmId/members
const createMember = async function (req, res, next) {
  try {
    const { farmId } = req.params;
    const { name, phone, email, roleOnFarm = "ATTENDANT", permissions } = req.body;

    if (!email || !name) {
      return res.status(400).json({ success: false, message: "Name and email are required" });
    }

    const farm = await prisma.farm.findUnique({ where: { id: farmId } });
    if (!farm) return res.status(404).json({ success: false, message: "Farm not found" });

    // 1. Check if user exists by email
    let user = await prisma.user.findUnique({ where: { email } });

    // 2. If user doesn't exist, create them with a default password
    if (!user) {
      const bcrypt = require('bcryptjs');
      const salt = await bcrypt.genSalt(10);
      // Default password is 'password123'. 
      const passwordHash = await bcrypt.hash("password123", salt); 

      user = await prisma.user.create({
        data: {
          name,
          email,
          phone,
          passwordHash,
          role: "ATTENDANT",
        },
      });
    }

    // 3. Check if already a member
    const existingMember = await prisma.farmMember.findUnique({
      where: { farmId_userId: { farmId, userId: user.id } },
    });

    if (existingMember) {
      return res.status(409).json({ success: false, message: "User is already a member of this farm" });
    }

    // 4. Add them to the farm
    const member = await prisma.farmMember.create({
      data: {
        farmId,
        userId: user.id,
        roleOnFarm,
        permissions: permissions ? JSON.stringify(permissions) : null,
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Attendant added successfully. Default password is 'password123'.",
      data: member,
    });
  } catch (error) {
    console.error("CREATE MEMBER ERROR:", error);
    return res.status(500).json({ success: false, message: "Failed to add member to farm" });
  }
};

// List all members of a farm GET /api/v1/farms/:farmId/members
const getMembers = async function (req, res, next) {
  try {
    //get farm ID from the url's query string
    const { farmId } = req.params;
    const getMembers = async function (req, res, next) {
  try {
    const { farmId } = req.params;

    const farm = await prisma.farm.findUnique({
      where: { id: farmId },
      select: { id: true },
    });

    if (!farm) {
      return res.status(404).json({ success: false, message: "Farm not found" });
    }

    const members = await prisma.farmMember.findMany({
      where: { farmId },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = members.map((m) => ({
      id: m.id,
      userId: m.userId,
      name: m.user?.name || "Unknown",
      email: m.user?.email || "Unknown",
      permanentId: m.user?.phone || null,
      roleOnFarm: m.roleOnFarm,
      title: m.title || null,
      permissions: m.permissions ? JSON.parse(m.permissions) : [],
      active: m.active,
      createdAt: m.createdAt,
    }));

    return res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted,
    });
  } catch (error) {
    console.error("GET MEMBERS ERROR:", error);
    // Return ensures we don't double-send
    return res.status(500).json({ success: false, message: "Failed to fetch farm members" });
  }
};

const formatted = members.map((m) => ({
  id: m.id,
  userId: m.userId,
  name: m.user.name,
  email: m.user.email,
  permanentId: m.user.phone,
  roleOnFarm: m.roleOnFarm,
  title: m.title,
  permissions: m.permissions ? JSON.parse(m.permissions) : [],
  active: m.active,
  createdAt: m.createdAt,
}));

res.json({ success: true, count: formatted.length, data: formatted });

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
const modifyMembers = async function (req, res) {
  try {
    const { memberId } = req.params;
    const { roleOnFarm, active } = req.body;

    const data = {};
    if (roleOnFarm !== undefined) {
      if (!["OWNER", "ATTENDANT"].includes(roleOnFarm)) {
        return res.status(400).json({ success: false, message: "Invalid role" });
      }
      data.roleOnFarm = roleOnFarm;
    }
    if (active !== undefined) data.active = active;

    const updated = await prisma.farmMember.update({
      where: { id: memberId },
      data,
      include: { user: { select: { id: true, name: true, email: true, phone: true } } },
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update member" });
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
