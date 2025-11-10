import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { AppModule } from '../src/app.module';
import {
  ensureTestEnv,
  prepareTestDatabase,
  cleanupTestDatabase,
} from './test-utils';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

describe('Staff bookings (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    ensureTestEnv();
    prepareTestDatabase();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
    cleanupTestDatabase();
  });

  beforeEach(async () => {
    await prisma.auditLog.deleteMany();
    await prisma.maintenanceWindow.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.room.deleteMany();
    await prisma.user.deleteMany();
  });

  const seedRoomAndUsers = async () => {
    const room = await prisma.room.create({
      data: {
        name: 'ECS 100',
        building: 'ECS',
        capacity: 40,
        av_equipment: 'Projector',
        location: 'ECS Building',
        url: 'http://example.com/ecs100',
      },
    });

    const staffHash = await bcrypt.hash('staff123', 10);
    const staff = await prisma.user.create({
      data: {
        username: 'staff-user',
        password: staffHash,
        email: 'staff-user@uvic.ca',
        name: 'Staff User',
        role: Role.STAFF,
      },
    });

    const otherHash = await bcrypt.hash('other123', 10);
    const otherStaff = await prisma.user.create({
      data: {
        username: 'other-user',
        password: otherHash,
        email: 'other-user@uvic.ca',
        name: 'Other Staff',
        role: Role.STAFF,
      },
    });

    return { room, staff, otherStaff };
  };

  it('creates a booking and prevents overlapping double booking', async () => {
    const { room, staff, otherStaff } = await seedRoomAndUsers();

    const create = await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-01',
        start_time: '10:00',
        end_time: '11:00',
        attendees: 10,
      })
      .expect(201);

    expect(create.body.data).toHaveLength(1);
    expect(create.body.data[0]).toMatchObject({
      room_id: room.room_id,
      booking_date: '2025-11-01',
      start_time: '10:00',
      end_time: '11:00',
      status: 'CONFIRMED',
    });

    await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: otherStaff.id,
        room_id: room.room_id,
        days: '2025-11-01',
        start_time: '10:30',
        end_time: '11:30',
        attendees: 8,
      })
      .expect(409)
      .expect((res) => {
        expect(res.body.message).toContain('Room already reserved');
      });
  });

  it('frees a timeslot after deleting the original booking', async () => {
    const { room, staff } = await seedRoomAndUsers();

    const create = await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-02',
        start_time: '09:00',
        end_time: '10:00',
        attendees: 12,
      })
      .expect(201);

    const bookingId = create.body.data[0].booking_id;

    await request(app.getHttpServer())
      .delete(`/staff/bookings/${bookingId}`)
      .expect(200);

    const rebook = await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-02',
        start_time: '09:00',
        end_time: '10:00',
        attendees: 12,
      })
      .expect(201);

    expect(rebook.body.data).toHaveLength(1);
  });

  it('sets booking status to CANCELLED via endpoint', async () => {
    const { room, staff } = await seedRoomAndUsers();

    const create = await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-03',
        start_time: '15:00',
        end_time: '16:00',
        attendees: 6,
      })
      .expect(201);

    const bookingId = create.body.data[0].booking_id;

    const cancelRes = await request(app.getHttpServer())
      .post(`/staff/bookings/${bookingId}/cancel`)
      .expect(200);

    expect(cancelRes.body.data.status).toBe('CANCELLED');

    const stored = await prisma.booking.findUnique({
      where: { booking_id: bookingId },
    });
    expect(stored?.status).toBe('CANCELLED');
  });

  it('supports bulk cancellation via /bookings/cancel', async () => {
    const { room, staff } = await seedRoomAndUsers();

    const bookingA = await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-03',
        start_time: '13:00',
        end_time: '14:00',
        attendees: 5,
      })
      .then((res) => res.body.data[0].booking_id);

    const bookingB = await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-04',
        start_time: '13:00',
        end_time: '14:00',
        attendees: 6,
      })
      .then((res) => res.body.data[0].booking_id);

    const bulk = await request(app.getHttpServer())
      .post('/bookings/cancel')
      .send({ ids: [bookingA, bookingB] })
      .expect(200);

    expect(bulk.body.deleted).toBe(2);

    const remaining = await prisma.booking.count();
    expect(remaining).toBe(0);
  });
});
