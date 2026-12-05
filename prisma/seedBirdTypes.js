const prisma = require("../src/prisma");

const birdTypes = [
  { code: "LAYERS", name: "Layers" },
  { code: "BROILERS", name: "Broilers" },
  { code: "NOILERS", name: "Noilers" },
  { code: "TURKEYS", name: "Turkeys" },
  { code: "OTHER", name: "Other" },
];

async function seedBirdTypes() {
  for (const birdType of birdTypes) {
    await prisma.birdType.upsert({
      where: {
        code: birdType.code,
      },
      update: {
        name: birdType.name,
      },
      create: birdType,
    });
  }

  console.log("Bird types seeded successfully");
}

seedBirdTypes()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
