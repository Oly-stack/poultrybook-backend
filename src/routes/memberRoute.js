const express = require("express");
const authenticate = require("../middleware/auth");
const authorise = require("../middleware/rbac");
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
  createMember,
);

router.get(
  "/farms/:farmId/members",
  authenticate,
  authorise(["OWNER"]),
  getMembers,
);

router.patch(
  "/members/:memberId",
  authenticate,
  authorise(["OWNER"]),
  modifyMembers,
);

router.delete(
  "/members/:memberId",
  authenticate,
  authorise(["OWNER"]),
  deleteMember,
);

module.exports = router;
