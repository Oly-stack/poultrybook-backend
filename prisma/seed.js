const prisma = require("../src/prisma");

const birdTypes = [
  { code: "LAYERS", name: "Layers" },
  { code: "BROILERS", name: "Broilers" },
  { code: "NOILERS", name: "Noilers" },
  { code: "TURKEYS", name: "Turkeys" },
];

async function seedBirdTypes() {
  try {
    for (const birdType of birdTypes) {
      await prisma.birdType.upsert({
        where: { code: birdType.code },
        update: { name: birdType.name },
        create: {
          code: birdType.code,
          name: birdType.name,
        },
      });
    }

    console.log("Bird types added.");
  } catch (error) {
    console.error("Could not add bird types:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

seedBirdTypes();