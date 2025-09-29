DROP TABLE IF EXISTS Booking;
DROP TABLE IF EXISTS Room;
DROP TABLE IF EXISTS User;

CREATE TABLE User (
  user_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  role        TEXT NOT NULL CHECK(role IN ('STAFF','ADMIN','REGISTAR'))
);

CREATE TABLE Room (
  room_id       INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  building      TEXT NOT NULL,
  capacity      INTEGER NOT NULL,
  av_equipment  TEXT NOT NULL,
  location      TEXT NOT NULL,
  url           TEXT NOT NULL
);

CREATE TABLE Booking (
  booking_id    INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL,
  room_id       INTEGER NOT NULL,
  booking_date  TEXT NOT NULL,
  start_time    TEXT NOT NULL,
  end_time      TEXT NOT NULL,
  attendees     INTEGER NOT NULL,
  status        TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','CONFIRMED','CANCELLED')),
  cancellation_reason TEXT,
  created_at    TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at    TEXT DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES User(user_id),
  FOREIGN KEY (room_id) REFERENCES Room(room_id)
);
