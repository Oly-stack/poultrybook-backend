const prisma = require("../prisma");

// GET /api/v1/bird-types
const getBirdType = async function (req, res, next) {
  try {
    const birdTypes = await prisma.birdType.findMany({
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    return res.status(200).json(birdTypes);
  } catch (error) {
    console.error("Fetch bird types error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch bird types",
    });
  }
};
module.exports = { getBirdType }; 