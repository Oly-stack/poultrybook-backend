const express = require("express");
const authenticate = require("../middleware/auth");
const requireRole = require("../middleware/rbac"); 
const prisma = require("../prisma");
const {
  createMember,
  getMembers,
  modifyMembers,
  deleteMember,
} = require("../controllers/memberController");

const router = express.Router();

router.post(
  "/farms/:farmId/members",
  authenticate,
  requireRole(["OWNER"]), 
  createMember,
);

router.get(
  "/farms/:farmId/members",
  authenticate,
  requireRole(["OWNER"]), 
  getMembers,
);

router.patch(
  "/members/:memberId",
  authenticate,
  requireRole(["OWNER"]), 
  modifyMembers,
);

router.delete(
  "/members/:memberId",
  authenticate,
  requireRole(["OWNER"]),
  deleteMember,
);

// POST /api/v1/farms/:farmId/invite
router.post(
  "/farms/:farmId/invite",
  authenticate,
  requireRole(["OWNER"]),
  async (req, res) => {
    try {
      const { farmId } = req.params;
      const { roleOnFarm = "ATTENDANT", title, permissions } = req.body;

      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      const invite = await prisma.invitationCode.create({
        data: {
          code,
          farmId,
          roleOnFarm,
          title,
          permissions: permissions ? JSON.stringify(permissions) : null,
          expiresAt,
        },
      });

      res.status(201).json({ success: true, data: invite });
    } catch (error) {
      res.status(500).json({ success: false, message: "Failed to generate code" });
    }
  }
);

// PUBLIC route — no auth. Checks if a code is valid before the form.
router.post("/invites/verify", async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ success: false, message: "Code is required" });

    const invite = await prisma.invitationCode.findUnique({
      where: { code: code.toUpperCase() },
      include: { farm: { select: { name: true } } },
    });

    if (!invite || invite.status === "USED") {
      return res.status(400).json({ success: false, message: "Invalid or already used code" });
    }
    if (new Date() > invite.expiresAt) {
      return res.status(400).json({ success: false, message: "This code has expired" });
    }

    res.json({
      success: true,
      data: {
        farmName: invite.farm.name,
        roleOnFarm: invite.roleOnFarm,
        title: invite.title,
        permissions: invite.permissions,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Get pending invites for a farm
router.get(
  "/farms/:farmId/invites",
  authenticate,
  requireRole(["OWNER"]),
  async (req, res) => {
    try {
      const invites = await prisma.invitationCode.findMany({
        where: { farmId: req.params.farmId, status: "PENDING" },
        select: { id: true, roleOnFarm: true, title: true, expiresAt: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      });
      res.json({ success: true, data: invites });
    } catch (error) {
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

// Revoke an invite
router.delete(
  "/invites/:id",
  authenticate,
  requireRole(["OWNER"]),
  async (req, res) => {
    try {
      await prisma.invitationCode.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: "Invite revoked" });
    } catch (error) {
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

module.exports = router;