const express = require("express");
const prisma = require("../prisma");
const { UserRole } = require("@prisma/client");

//creating an express router
const router = express.Router();

// POST /api/members
router.post("/", async (req, res) => {
  try {
    const { farmId, userId } = req.body;
    let { roleOnFarm } = req.body;

    // Checking if roleOnFarm is omitted
    if (!roleOnFarm || roleOnFarm === "") {
      roleOnFarm = UserRole.ATTENDANT;
    }

    // Check if fields are missing
    if (!farmId || !userId) {
      return res
        .status(400)
        .json({ error: "Please provide farmId and userId." });
    }

    //A guard to validate the role.
    const allowedRoles = Object.values(UserRole);
    if (!allowedRoles.includes(roleOnFarm)) {
      return res.status(400).json({ error: "Invalid roleOnFarm." });
    }

    //Create a new member
    const member = await prisma.farmMember.create({
      data: {
        farmId,
        userId,
        roleOnFarm,
      },
    });

    return res.status(201).json(member);
  } catch (error) {
    console.error("MEMBER ERROR:", error); // <-- This prints the real error to your terminal
    res.status(500).json({ error: "Server error during member creation." });
  }
});
module.exports = router;
