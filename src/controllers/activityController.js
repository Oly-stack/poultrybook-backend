const prisma = require('../prisma');

// Return the latest 10 farm activities each GET /api/v1/farms/:farmId/activity
const getFarmActivities = async function (req, res, next) {
  try {
    const { farmId } = req.params;

    // Check that the farm exists
    const farm = await prisma.farm.findUnique({
      where: { id: farmId },
      select: { id: true },
    });

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm not found",
      });
    }

    // Fetch all three activity types concurrently
    const [dailyLogs, expenses, sales] = await Promise.all([
      prisma.dailyLog.findMany({
        where: {
          flock: {
            farmId,
          },
        },
        select: {
          id: true,
          createdAt: true,
          logDate: true,
          eggsGood: true,
          eggsCracked: true,
          mortalityCount: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
      }),

      prisma.expense.findMany({
        where: { farmId },
        select: {
          id: true,
          createdAt: true,
          category: true,
          amount: true,
          note: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
      }),

      prisma.sale.findMany({
        where: { farmId },
        select: {
          id: true,
          createdAt: true,
          saleType: true,
          quantity: true,
          unit: true,
          amount: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
      }),
    ]);

    // Convert each record into the activity response format
    const activities = [
      ...dailyLogs.map((log) => ({
        type: "log",
        id: log.id,
        date: log.createdAt,
        summary: `Daily log recorded: ${log.eggsGood} good eggs, ${log.eggsCracked} cracked eggs, ${log.mortalityCount} mortality`,
      })),

      ...expenses.map((expense) => ({
        type: "expense",
        id: expense.id,
        date: expense.createdAt,
        summary: `Expense recorded: ${expense.category}, amount ${expense.amount}${expense.note ? ` - ${expense.note}` : ""}`,
      })),

      ...sales.map((sale) => ({
        type: "sale",
        id: sale.id,
        date: sale.createdAt,
        summary: `Sale recorded: ${sale.quantity} ${sale.unit} of ${sale.saleType}, amount ${sale.amount}`,
      })),
    ];

    // Sort all activity types together by createdAt
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Return only the latest 20 events
    const latestActivities = activities.slice(0, 20);

    return res.status(200).json({
      success: true,
      results: latestActivities.length,
      data: latestActivities,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch farm activity",
    });
  }
};

module.exports = { getFarmActivities };
