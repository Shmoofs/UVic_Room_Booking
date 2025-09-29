import fs from "fs";
import csv from "csv-parser";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const rooms = [];
  fs.createReadStream("./data/uvic_rooms.csv")
    .pipe(csv())
    .on("data", (row) => rooms.push(row))
    .on("end", async () => {
      for (const r of rooms) {
        await prisma.room.create({
          data: {
            name: r.Room,
            building: r.Building,
            capacity: parseInt(r.Capacity, 10),
            av_equipment: r["AV Equipment"],
            location: r.Location,
            url: r.URL,
          },
        });
      }
      console.log("Rooms imported successfully!");
      await prisma.$disconnect();
    });
}

main();

