// testRooms.js
require("dotenv").config();
const { PrismaClient } = require("./src/backend/hello-prisma/generated/prisma"); // adjust if necessary
const prisma = new PrismaClient();

/**
 * Helpful functions that map to your functional requirements.
 * Use them interactively or call them from main().
 */

// Create a user (default role is specified in schema = no default so pass role)
//async function createUser({ email, name, role = "STAFF" }) {
  //return prisma.user.create({ data: { email, name, role } });
//}

async function createUser({ email, name, role = "STAFF" }) {
  return prisma.user.upsert({
    where: { email },
    update: { name, role },
    create: { email, name, role },
  });
}

// Promote user (admin action)
async function promoteUser(email, newRole) {
  return prisma.user.update({
    where: { email },
    data: { role: newRole },
  });
}

// Registrar adds a room
async function addRoom({ name, building, capacity, av_equipment, location, url }) {
  return prisma.room.create({
    data: { name, building, capacity, av_equipment, location, url },
  });
}

// Create booking (basic)
async function createBooking({ user_id, room_id, booking_date, start_time, end_time, attendees }) {
  return prisma.booking.create({
    data: {
      user_id,
      room_id,
      booking_date,
      start_time,
      end_time,
      attendees,
    },
  });
}

// Cancel booking with reason (staff)
async function cancelBooking(booking_id, reason) {
  return prisma.booking.update({
    where: { booking_id },
    data: { status: "CANCELLED", cancellation_reason: reason },
  });
}

// Search rooms by filters (building, minCapacity)
async function searchRooms({ building, minCapacity = 0 }) {
  const where = {};
  if (building) where.building = building;
  if (minCapacity) where.capacity = { gte: minCapacity };

  return prisma.room.findMany({ where });
}

// Search available rooms by date/time and optional building/minCapacity
// This is a simple implementation: it fetches candidate rooms and removes those
// that have an overlapping booking on that date.
async function searchAvailableRooms({ booking_date, start_time, end_time, building, minCapacity = 0 }) {
  const candidates = await prisma.room.findMany({
    where: {
      ...(building ? { building } : {}),
      capacity: { gte: minCapacity },
    },
  });

  const available = [];
  for (const r of candidates) {
    const overlapping = await prisma.booking.findFirst({
      where: {
        room_id: r.room_id,
        booking_date,
        AND: [
          { start_time: { lt: end_time } }, // booking.start < requested.end
          { end_time: { gt: start_time } }, // booking.end > requested.start
        ],
        status: { not: "CANCELLED" },
      },
    });

    if (!overlapping) available.push(r);
  }

  return available;
}

// Booking history and filters (for staff/personal view)
async function bookingHistory({ user_id, fromDate, toDate, building }) {
  return prisma.booking.findMany({
    where: {
      user_id,
      ...(fromDate || toDate
        ? {
            booking_date: {
              ...(fromDate ? { gte: fromDate } : {}),
              ...(toDate ? { lte: toDate } : {}),
            },
          }
        : {}),
      ...(building
        ? {
            room: {
              building,
            },
          }
        : {}),
    },
    include: { room: true },
    orderBy: { booking_date: "desc" },
  });
}

// Registrar analytics: bookings + cancellations per user, avg attendees per room
async function registrarAnalytics({ sinceDate } = {}) {
  const whereClause = sinceDate ? { created_at: { gte: new Date(sinceDate) } } : {};

  // fetch relevant bookings
  const bookings = await prisma.booking.findMany({
    where: whereClause,
    include: { user: true, room: true },
  });

  // aggregate in JS (simple)
  const byUser = {};
  const byRoom = {};
  let totalAttendees = 0;

  for (const b of bookings) {
    const uid = b.user_id;
    byUser[uid] = byUser[uid] || { user: b.user ? b.user.email : uid, bookings: 0, cancellations: 0 };
    byUser[uid].bookings += 1;
    if (b.status === "CANCELLED") byUser[uid].cancellations += 1;

    const rid = b.room_id;
    byRoom[rid] = byRoom[rid] || { room: b.room ? `${b.room.building} ${b.room.name}` : rid, bookings: 0, totalAttendees: 0 };
    byRoom[rid].bookings += 1;
    byRoom[rid].totalAttendees += (b.attendees || 0);

    totalAttendees += (b.attendees || 0);
  }

  // compute avg attendees per room
  for (const rid of Object.keys(byRoom)) {
    byRoom[rid].avgAttendees = byRoom[rid].bookings ? byRoom[rid].totalAttendees / byRoom[rid].bookings : 0;
  }

  return { byUser, byRoom, totalBookings: bookings.length, totalAttendees };
}

// Admin audit logs (list bookings with who created them and when)
async function adminAuditLogs({ limit = 200 } = {}) {
  return prisma.booking.findMany({
    include: { user: true, room: true },
    orderBy: { created_at: "desc" },
    take: limit,
  });
}

// Registrar edits a room
async function updateRoom(room_id, data) {
  return prisma.room.update({ where: { room_id }, data });
}

// Registrar edits a booking
async function updateBooking(booking_id, data) {
  return prisma.booking.update({ where: { booking_id }, data });
}

// SSO / login link: upsert user on login (example)
async function handleSSOLogin({ email, name }) {
  // treat first-time SSO users as STAFF by default
  const user = await prisma.user.upsert({
    where: { email },
    update: { name },
    create: { email, name, role: "STAFF" },
  });
  return user;
}

/**
 * main() - demo usage.
 * Uncomment the operations you want to test.
 */
async function main() {
  console.log("==== Seed Verification ====");

  // Rooms check
  const roomCount = await prisma.room.count();
  const sampleRooms = await prisma.room.findMany({ take: 3 });
  console.log(`📌 Rooms in DB: ${roomCount}`);
  console.log("➡️ Sample rooms:", sampleRooms);

  // Users check
  const users = await prisma.user.findMany();
  console.log(`📌 Users in DB: ${users.length}`);
  console.log("➡️ Users:", users);

  // Bookings check
  const bookings = await prisma.booking.findMany({
    include: { user: true, room: true },
  });
  console.log(`📌 Bookings in DB: ${bookings.length}`);
  console.log("➡️ Bookings:", bookings);

  console.log("==== End Verification ====");



  //console.log("==== example: show all rooms ====");
  //const rooms = await prisma.room.findMany();
  //console.log("Rooms:", rooms.length);

  // -----------------------
  // create test users (uncomment to run)
  // -----------------------
  await createUser({ email: "alice@uvic.ca", name: "Alice" });
  await createUser({ email: "bob@uvic.ca", name: "Bob" });

  // -----------------------
  // promote user (admin)
  // -----------------------
  // await promoteUser("alice@uvic.ca", "ADMIN");

  // -----------------------
  // registrar adds a room (uncomment to create)
  // -----------------------
  // const newRoom = await addRoom({
  //   name: "ECS 999",
  //   building: "ECS",
  //   capacity: 50,
  //   av_equipment: "Projector",
  //   location: "Floor 9",
  //   url: "http://uvic.ca/rooms/ecs999",
  // });
  // console.log("New Room:", newRoom);

  // -----------------------
  // create a booking (uncomment & use real IDs)
  // -----------------------
  // const booking = await createBooking({
  //   user_id: 3, // replace with actual user_id from your DB
  //   room_id: 1, // replace with actual room_id
  //   booking_date: "2025-10-12",
  //   start_time: "09:00",
  //   end_time: "10:30",
  //   attendees: 10,
  // });
  // console.log("Booking created:", booking);

  // -----------------------
  // cancel a booking (uncomment)
  // -----------------------
  // await cancelBooking(booking.booking_id, "Class cancelled");

  // -----------------------
  // search rooms by building/capacity
  // -----------------------
  // const filteredRooms = await searchRooms({ building: "ECS", minCapacity: 30 });
  // console.log("Filtered Rooms:", filteredRooms.length);

  // -----------------------
  // search available rooms for a time
  // -----------------------
  // const available = await searchAvailableRooms({
  //   booking_date: "2025-10-12",
  //   start_time: "09:00",
  //   end_time: "10:30",
  //   building: "ECS",
  //   minCapacity: 10,
  // });
  // console.log("Available rooms:", available.map(r => `${r.building} ${r.name}`));

  // -----------------------
  // booking history for a user
  // -----------------------
  // const history = await bookingHistory({ user_id: 3, fromDate: "2025-01-01", toDate: "2025-12-31", building: "ECS" });
  // console.log("History count:", history.length);

  // -----------------------
  // registrar analytics
  // -----------------------
  // const analytics = await registrarAnalytics({ sinceDate: "2025-01-01" });
  // console.log("Analytics summary:", analytics.totalBookings, "bookings");

  // -----------------------
  // admin audit logs
  // -----------------------
  // const logs = await adminAuditLogs({ limit: 50 });
  // console.log("Audit logs:", logs.length);

  // -----------------------
  // update room/booking
  // -----------------------
  // await updateRoom(1, { capacity: 80 });
  // await updateBooking(1, { attendees: 45 });

  // -----------------------
  // sample SSO login upsert
  // -----------------------
  // const ssoUser = await handleSSOLogin({ email: "ssouser@uvic.ca", name: "SSO Person" });
  // console.log("SSO user:", ssoUser);

  console.log("done.");
}

main()
  .catch((e) => {
    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

