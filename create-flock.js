const prisma = require("./src/prisma");

async function createFlock() {
  try {
    const flock = await prisma.flock.create({
      data: {
        farmId: "07d6cd6f-7541-400a-abe7-36193f878ba1",
        birdTypeId: "636084cc-cd0c-4d1f-bb51-62adbf55fc82",
        name: "Layer Flock 1",
        quantity: 500,
        startDate: new Date("2026-11-30"),
      },
    });

    console.log("Flock created successfully:");
    console.log(flock);
  } catch (error) {
    console.error("Error creating flock:");
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

createFlock();