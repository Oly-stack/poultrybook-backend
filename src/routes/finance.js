const express = require("express");
const prisma = require("../prisma");
const authMiddleware = require("../middleware/auth");
const requireRole = require("../middleware/rbac");
const router = express.Router();

// Record Expense
router.post("/expenses", authMiddleware, requireRole(["OWNER"]), async (req, res) => {
  try {
    const {
      farmId,
      flockId,
      category,
      amount,
      expenseDate,
      note,
    } = req.body;

    const validCategories = [
      "FEED",
      "DRUGS",
      "LABOUR",
      "UTILITIES",
      "OTHER",
    ];

    if (!validCategories.includes(category)) {
      return res.status(400).json({
        message: "Invalid expense category",
      });
    }

    const expense = await prisma.expense.create({
      data: {
        farmId,
        flockId: flockId || null,
        category,
        amount,
        expenseDate: expenseDate
          ? new Date(expenseDate)
          : undefined,
        note, createdById: req.user.userId,
      },
    });

    res.status(201).json({
      message: "Expense recorded successfully",
      expense,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to record expense",
      error: error.message,
    });
  }
});

//  Get Expenses for a Farm
router.get("/expenses/:farmId", authMiddleware, requireRole(["OWNER"]), async (req, res) => {
  try {
    const { farmId } = req.params;
    const { flockId } = req.query;

    const expenses = await prisma.expense.findMany({
      where: {
        farmId,
        ...(flockId ? { flockId } : {}),
      },
      orderBy: {
        expenseDate: "desc",
      },
    });

    res.status(200).json(expenses);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch expenses",
      error: error.message,
    });
  }
});

// Record Sale
router.post("/sales", authMiddleware, requireRole(["OWNER"]), async (req, res) => {
  try {
    const {
      farmId,
      flockId,
      saleType,
      quantity,
      unit,
      amount,
      saleDate,
      note,
    } = req.body;

    const validSaleTypes = ["EGGS", "BIRDS", "OTHER"];

    if (!validSaleTypes.includes(saleType)) {
      return res.status(400).json({
        message: "Invalid sale type",
      });
    }

    const sale = await prisma.sale.create({
      data: {
        farmId,
        flockId: flockId || null,
        saleType,
        quantity,
        unit,
        amount,
        saleDate: saleDate
          ? new Date(saleDate)
          : undefined,
        note, createdById: req.user.userId,
      },
    });

    res.status(201).json({
      message: "Sale recorded successfully",
      sale,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to record sale",
      error: error.message,
    });
  }
});

// Get Sales for a Farm
router.get("/sales/:farmId", authMiddleware, requireRole(["OWNER"]), async (req, res) => {
  try {
    const { farmId } = req.params;

    const sales = await prisma.sale.findMany({
      where: { farmId },
      orderBy: {
        saleDate: "desc",
      },
    });

    res.status(200).json(sales);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch sales",
      error: error.message,
    });
  }
});

module.exports = router;