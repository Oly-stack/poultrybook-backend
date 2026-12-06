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
      const { roleOnFarm = "ATTENDANT" } = req.body;

      // Generate a random 6-character code (e.g., "A1B2C3")
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      
      // Expire in 24 hours
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      const invite = await prisma.invitationCode.create({
        data: { code, farmId, roleOnFarm, expiresAt },
      });

      res.status(201).json({
        success: true,
        message: "Temporary code generated successfully",
        data: invite,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: "Failed to generate code" });
    }
  }
);

module.exports = router;