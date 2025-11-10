// import db from '../lib/db';

// db.exec(`
//   CREATE TABLE IF NOT EXISTS time_slots (
//     id INTEGER PRIMARY KEY AUTOINCREMENT,
//     slot_time TEXT NOT NULL,
//     is_available INTEGER DEFAULT 1
//   );

//   CREATE TABLE IF NOT EXISTS appointments (
//     id INTEGER PRIMARY KEY AUTOINCREMENT,
//     slot_id INTEGER,
//     customer_name TEXT,
//     customer_email TEXT,
//     appointment_date TEXT,
//     FOREIGN KEY (slot_id) REFERENCES time_slots(id)
//   );
// `);

// console.log("✅ Database initialized");
