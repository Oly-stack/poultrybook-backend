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
  authorise(["OWNER"]),
  requireRole(["OWNER"]), 
  createMember,
);

router.get(
  "/farms/:farmId/members",
  authenticate,
  authorise(["OWNER"]),
  requireRole(["OWNER"]), 
  getMembers,
);

router.patch(
  "/members/:memberId",
  authenticate,
  authorise(["OWNER"]),
  requireRole(["OWNER"]),
  modifyMembers,
);

router.delete(
  "/members/:memberId",
  authenticate,
  authorise(["OWNER"]),
  requireRole(["OWNER"]),
  deleteMember,
);

module.exports = router;