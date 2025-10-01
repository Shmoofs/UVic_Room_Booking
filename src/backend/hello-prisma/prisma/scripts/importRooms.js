// scripts/importRooms.js
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const { PrismaClient } = require("../../generated/prisma");

const prisma = new PrismaClient();

// CSV path relative to project root
const csvPath = path.join(process.cwd(), "data/uvic_rooms.csv");

async function main() {
  const rooms = [];

  fs.createReadStream(csvPath)
    .pipe(csv())
    .on("data", (row) => {
      rooms.push({
        name: row["Room"],
        building: row["Building"],
        capacity: parseInt(row["Capacity"], 10),
        av_equipment: row["AV Equipment"],
        location: row["Location"],
        url: row["URL"],
      });
    })
    .on("end", async () => {
      console.log(`Importing ${rooms.length} rooms...`);

      for (const room of rooms) {
        await prisma.room.create({ data: room });
      }

      console.log("✅ Import finished");
      await prisma.$disconnect();
    });
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});

