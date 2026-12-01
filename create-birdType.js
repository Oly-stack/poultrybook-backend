const prisma = require("./src/prisma");

async function createBirdType() {
  try {
    const birdType = await prisma.birdType.upsert({
      where: {
        code: "LAYERS",
      },
      update: {},
      create: {
        code: "LAYERS",
        name: "Layers",
      },
    });

    console.log("BirdType created or already exists:");
    console.log(birdType);
  } catch (error) {
    console.error("Error creating BirdType:");
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

createBirdType();