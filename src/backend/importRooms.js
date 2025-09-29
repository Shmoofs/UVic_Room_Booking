import fs from "fs";
import csv from "csv-parser";
import Database from "better-sqlite3";

const db = new Database("./dev.db"); // your SQLite file

async function main() {
  const results = [];

  fs.createReadStream("/home/mayaholung/group_4_proj/data/uvic_rooms.csv")
    .pipe(csv())
    .on("data", (row) => results.push(row))
    .on("end", () => {
      const stmt = db.prepare(`
        INSERT INTO Room (name, building, capacity, av_equipment, location, url)
        VALUES (@name, @building, @capacity, @av_equipment, @location, @url)
      `);

      const insertMany = db.transaction((rooms) => {
        for (const r of rooms) {
          stmt.run({
            name: r.Room,
            building: r.Building,
            capacity: parseInt(r.Capacity, 10),
            av_equipment: r["AV Equipment"],
            location: r.Location,
            url: r.URL
          });
        }
      });

      insertMany(results);
      console.log("Rooms imported successfully!");
    });
}

main();

