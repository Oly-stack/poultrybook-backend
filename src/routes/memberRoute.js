const express = require("express");
const authenticate = require("../middleware/auth");
const requireRole = require("../middleware/rbac"); 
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

module.exports = router;