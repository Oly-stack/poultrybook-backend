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
const { generateCode } = require("../utils/generateCode");

router.post(
  "/farms/:farmId/invites",
  authenticate,
  requireRole(["OWNER"]),
  async (req, res) => {
    try {
      const { farmId } = req.params;
      const { roleOnFarm = "ATTENDANT", title, permissions } = req.body;

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 48); // 48 hours

      // Retry up to 3 times on unique collision
      let invite;
      for (let attempt = 0; attempt < 3; attempt++) {
        const code = generateCode(8);
        try {
          invite = await prisma.invitationCode.create({
            data: {
              code,
              farmId,
              roleOnFarm,
              title,
              permissions: permissions ? JSON.stringify(permissions) : null,
              createdById: req.user.userId,
              expiresAt,
            },
          });
          break;
        } catch (err) {
          if (err.code !== "P2002" || attempt === 2) throw err;
          // P2002 = unique constraint violation; retry with new code
        }
      }

      res.status(201).json({ success: true, data: invite });
    } catch (error) {
      console.error("INVITE ERROR:", error);
      res.status(500).json({ success: false, message: "Failed to generate code" });
    }
  }
);

// PUBLIC route — no auth. Checks if a code is valid before the form.
router.post("/invites/verify", async (req, res) => {
  try {
    const { code } = req.body;
    // Always return the same error message to prevent enumeration
    const genericError = { success: false, message: "Invalid or expired code" };

    if (!code) return res.status(400).json(genericError);

    const invite = await prisma.invitationCode.findUnique({
      where: { code: code.toUpperCase() },
      include: { farm: { select: { name: true } } },
    });

    if (!invite || invite.status !== "PENDING" || new Date() > invite.expiresAt) {
      return res.status(400).json(genericError);
    }

    res.json({
      success: true,
      data: {
        farmName: invite.farm.name,
        roleOnFarm: invite.roleOnFarm,
        title: invite.title,
        permissions: invite.permissions ? JSON.parse(invite.permissions) : [],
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