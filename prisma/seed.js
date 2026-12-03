const prisma = require("../src/prisma");

async function main() {
  console.log("Starting database seed...");

  // 1. Seed Bird Types
  const birdTypesData = [
    { code: "LAYERS", name: "Layers" },
    { code: "BROILERS", name: "Broilers" },
    { code: "NOILERS", name: "Noilers" },
    { code: "TURKEYS", name: "Turkeys" },
  ];

  for (const bt of birdTypesData) {
    await prisma.birdType.upsert({
      where: { code: bt.code },
      update: { name: bt.name },
      create: { code: bt.code, name: bt.name },
    });
  }
  console.log("✅ Bird Types added.");

  // Get the IDs of the bird types for linking
  const layers = await prisma.birdType.findUnique({ where: { code: "LAYERS" } });
  const broilers = await prisma.birdType.findUnique({ where: { code: "BROILERS" } });

  // 2. Seed Breeds (Examples)
  const breedsData = [
    { name: "ISA Brown", birdTypeId: layers.id },
    { name: "Bovans Brown", birdTypeId: layers.id },
    { name: "Marshall", birdTypeId: broilers.id },
    { name: "Cobb 500", birdTypeId: broilers.id },
  ];

  for (const breed of breedsData) {
    // We use findFirst because Breed doesn't have a unique code field
    const existingBreed = await prisma.breed.findFirst({ where: { name: breed.name } });
    if (!existingBreed) {
      await prisma.breed.create({ data: breed });
    }
  }
  console.log("✅ Breeds added.");

  // 3. Seed Vaccination Templates (Examples)
  const vaccinesData = [
    { birdTypeId: layers.id, name: "Gumboro (1st)", dayOffset: 7, vaccineName: "Gumboro" },
    { birdTypeId: layers.id, name: "Newcastle (1st)", dayOffset: 10, vaccineName: "Lasota" },
    { birdTypeId: broilers.id, name: "Gumboro", dayOffset: 7, vaccineName: "Gumboro" },
    { birdTypeId: broilers.id, name: "Newcastle", dayOffset: 14, vaccineName: "Lasota" },
  ];

  for (const vac of vaccinesData) {
    const existingVac = await prisma.vaccinationTemplate.findFirst({ where: { name: vac.name } });
    if (!existingVac) {
      await prisma.vaccinationTemplate.create({ data: vac });
    }
  }
  console.log("✅ Vaccination Templates added.");

  console.log("Seeding complete! 🚀");
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });