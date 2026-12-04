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

// Get Monthly Profit and Loss Summary
router.get("/summary", authMiddleware, requireRole(["OWNER"]), async (req, res) => {
  try {
    const { farmId, month } = req.query;

    // Validate query parameters
    if (!farmId || !month) {
      return res.status(400).json({
        success: false,
        message: "farmId and month are required",
      });
    }

    // Validate month format (YYYY-MM)
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return res.status(400).json({
        success: false,
        message: "Invalid month format. Use YYYY-MM",
      });
    }

    // Calculate start and end dates
    const startDate = new Date(`${month}-01T00:00:00.000Z`);

    const [year, monthNumber] = month.split("-").map(Number);

    const endDate = new Date(Date.UTC(year, monthNumber, 1));

    // Fetch monthly sales and expenses
    const [sales, expenses] = await Promise.all([
      prisma.sale.findMany({
        where: {
          farmId,
          saleDate: {
            gte: startDate,
            lt: endDate,
          },
        },
      }),

      prisma.expense.findMany({
        where: {
          farmId,
          expenseDate: {
            gte: startDate,
            lt: endDate,
          },
        },
      }),
    ]);

    // Calculate total income
    const totalIncome = sales.reduce(
      (total, sale) => total + Number(sale.amount),
      0
    );

    // Calculate total expenses
    const totalExpenses = expenses.reduce(
      (total, expense) => total + Number(expense.amount),
      0
    );

    // Group sales by type
    const salesBreakdown = {};

    sales.forEach((sale) => {
      salesBreakdown[sale.saleType] =
        (salesBreakdown[sale.saleType] || 0) + Number(sale.amount);
    });

    // Group expenses by category
    const expensesByCategory = {};

    expenses.forEach((expense) => {
      expensesByCategory[expense.category] =
        (expensesByCategory[expense.category] || 0) +
        Number(expense.amount);
    });

    return res.status(200).json({
      success: true,
      month,
      totalIncome,
      totalExpenses,
      profit: totalIncome - totalExpenses,
      breakdown: {
        sales: salesBreakdown,
        expensesByCategory,
      },
    });

  } catch (error) {
    console.error("MONTHLY FINANCE SUMMARY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate monthly financial summary",
      error: error.message,
    });
  }
});

module.exports = router;