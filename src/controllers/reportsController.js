const prisma = require("../prisma");
const { objectsToCsv } = require("../utils/utilityFunctions");

// Export flock report as CSV using GET /api/v1/reports/export/:flockId
const getReport = async function (req, res) {
  try {
    const { flockId } = req.params;
    const { format = "csv" } = req.query;

    // Currently only CSV is supported
    if (format !== "csv") {
      return res.status(400).json({
        success: false,
        message: "Only CSV format is currently supported",
      });
    }

    // Check that the flock exists
    const flock = await prisma.flock.findUnique({
      where: {
        id: flockId,
      },
    });

    if (!flock) {
      return res.status(404).json({
        success: false,
        message: "Flock not found",
      });
    }

    // Fetch Daily Logs
    const dailyLogs = await prisma.dailyLog.findMany({
      where: {
        flockId,
      },
      orderBy: {
        logDate: "asc",
      },
    });

    // Fetch Expenses
    const expenses = await prisma.expense.findMany({
      where: {
        flockId,
      },
      orderBy: {
        expenseDate: "asc",
      },
    });

    // Fetch Sales
    const sales = await prisma.sale.findMany({
      where: {
        flockId,
      },
      orderBy: {
        saleDate: "asc",
      },
    });

    // Combine all records
    const reportRecords = [
      ...dailyLogs.map((log) => ({
        recordType: "DAILY_LOG",
        id: log.id,
        date: log.logDate,
        eggsGood: log.eggsGood,
        eggsCracked: log.eggsCracked,
        feedTypeId: log.feedTypeId,
        feedQuantity: log.feedQuantity,
        feedUnit: log.feedUnit,
        mortalityCount: log.mortalityCount,
        waterQuantity: log.waterQuantity,
        waterUnit: log.waterUnit,
        waterNote: log.waterNote,
        medicationNote: log.medicationNote,
        notes: log.notes,
        createdById: log.createdById,
      })),

      ...expenses.map((expense) => ({
        recordType: "EXPENSE",
        id: expense.id,
        date: expense.expenseDate,
        category: expense.category,
        amount: expense.amount,
        note: expense.note,
        createdById: expense.createdById,
      })),

      ...sales.map((sale) => ({
        recordType: "SALE",
        id: sale.id,
        date: sale.saleDate,
        saleType: sale.saleType,
        quantity: sale.quantity,
        unit: sale.unit,
        amount: sale.amount,
        note: sale.note,
        createdById: sale.createdById,
      })),
    ];

    // Generate CSV
    const csvString = objectsToCsv(reportRecords);

    // Download headers
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="flock-report.csv"',
    );

    return res.status(200).send(csvString);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to export flock report",
      error: error.message,
    });
  }
};
module.exports = { getReport };