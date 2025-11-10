#!/usr/bin/node
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { PrismaClient } = require('@prisma/client'); // adjust if needed

const prisma = new PrismaClient();

async function importRoomsCsv(csvPath) {
  if (!fs.existsSync(csvPath)) {
    console.log('[seed] CSV not found at', csvPath);
    return;
  }

  const rows = [];
  await new Promise((resolve, reject) => {
    fs.createReadStream(csvPath)
      .pipe(csv())
      .on('data', (data) => rows.push(data))
      .on('end', resolve)
      .on('error', reject);
  });

  console.log(`[seed] Found ${rows.length} rows in CSV. Importing...`);

  for (const r of rows) {
    // flexible column mapping (handles common header name variations)
    const name = r.name || r.room || r['Room Name'] || r.Room || r.room_name;
    const building = r.building || r.Building || r.build;
    const capacityRaw = r.capacity || r.Capacity || r.Cap || '0';
    const capacity = parseInt(capacityRaw.toString().trim() || '0', 10) || 0;
    const av_equipment =
      r.av_equipment || r.AV || r['AV Equipment'] || r.av || '';
    const location = r.location || r.Location || r.loc || '';
    const url = r.url || r.URL || '';

    if (!name || !building) {
      console.warn('[seed] skipping row - missing name/building:', r);
      continue;
    }

    // idempotent: check by name+building, update if present
    const existing = await prisma.room.findFirst({
      where: { name, building },
    });

    if (!existing) {
      await prisma.room.create({
        data: {
          name,
          building,
          capacity,
          av_equipment,
          location,
          url,
        },
      });
    } else {
      // update non-idempotent fields (capacity/av/location/url) in case CSV changed
      await prisma.room.update({
        where: { room_id: existing.room_id },
        data: {
          capacity,
          av_equipment,
          location,
          url,
        },
      });
    }
  }

  console.log('[seed] Rooms import complete.');
}

async function seedUsersAndExampleBooking() {
  const bcrypt = require('bcryptjs');

  // upsert example users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@uvic.ca' },
    update: {
      name: 'Admin User',
      role: 'ADMIN',
      password: await bcrypt.hash('admin123', 10),
    },
    create: {
      username: 'admin',
      email: 'admin@uvic.ca',
      name: 'Admin User',
      role: 'ADMIN',
      password: await bcrypt.hash('admin123', 10),
    },
  });

  const staff1 = await prisma.user.upsert({
    where: { email: 'staff1@uvic.ca' },
    update: {
      name: 'Staff User',
      role: 'STAFF',
      password: await bcrypt.hash('staff123', 10),
    },
    create: {
      username: 'staff1',
      email: 'staff1@uvic.ca',
      name: 'Staff User',
      role: 'STAFF',
      password: await bcrypt.hash('staff123', 10),
    },
  });

  const staff2 = await prisma.user.upsert({
    where: { email: 'staff2@uvic.ca' },
    update: {
      name: 'Staff User',
      role: 'STAFF',
      password: await bcrypt.hash('staff123', 10),
    },
    create: {
      username: 'staff2',
      email: 'staff2@uvic.ca',
      name: 'Staff User',
      role: 'STAFF',
      password: await bcrypt.hash('staff123', 10),
    },
  });

  const registrar = await prisma.user.upsert({
    where: { email: 'registrar@uvic.ca' },
    update: {
      name: 'Registrar User',
      role: 'REGISTRAR',
      password: await bcrypt.hash('registrar123', 10),
    },
    create: {
      username: 'registrar',
      email: 'registrar@uvic.ca',
      name: 'Registrar User',
      role: 'REGISTRAR',
      password: await bcrypt.hash('registrar123', 10),
    },
  });

  console.log('✅ Seeded users:', {
    admin: admin.username,
    staff1: staff1.username,
    staff2: staff2.username,
    registrar: registrar.username,
  });

  // create an example booking if rooms exist
  const firstRoom = await prisma.room.findFirst();
  if (firstRoom) {
    // check if a similar booking already exists to avoid duplicates
    const existingBooking = await prisma.booking.findFirst({
      where: {
        user_id: staff1.id,
        room_id: firstRoom.room_id,
        booking_date: '2025-10-10',
        start_time: '14:00',
        end_time: '16:00',
      },
    });

    if (!existingBooking) {
      const booking = await prisma.booking.create({
        data: {
          user_id: staff1.id,
          room_id: firstRoom.room_id,
          booking_date: '2025-10-10',
          start_time: '14:00',
          end_time: '16:00',
          attendees: 20,
        },
      });
      console.log('[seed] Example booking created:', booking.booking_id);
    } else {
      console.log('[seed] Example booking already exists, skipping.');
    }
  } else {
    console.log('[seed] No rooms found yet; skip creating example booking.');
  }
}

async function main() {
  const csvPath = path.join(__dirname, 'uvic_rooms.csv');
  await importRoomsCsv(csvPath);
  await seedUsersAndExampleBooking();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
