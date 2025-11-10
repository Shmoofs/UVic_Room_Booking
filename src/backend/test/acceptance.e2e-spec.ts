import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  ensureTestEnv,
  prepareTestDatabase,
  cleanupTestDatabase,
} from './test-utils';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { RolesGuard } from '../src/auth/roles.guard';

describe('Acceptance flows (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    ensureTestEnv();
    prepareTestDatabase();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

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

  it('Staff can sign in, search, book, and see booking persisted', async () => {
    const room = await prisma.room.create({
      data: {
        name: 'ACPT 101',
        building: 'ACPT',
        capacity: 60,
        av_equipment: 'Projector',
        location: 'Acceptance Hall',
        url: 'http://example.com/acpt101',
      },
    });

    const password = 'acceptance-pass';
    const staffPasswordHash = await bcrypt.hash(password, 10);
    const staff = await prisma.user.create({
      data: {
        username: 'staff-acceptance',
        password: staffPasswordHash,
        email: 'staff-acceptance@uvic.ca',
        name: 'Acceptance Staff',
        role: 'STAFF',
      },
    });

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'staff-acceptance', password })
      .expect(201);

    expect(login.body.user).toMatchObject({
      username: 'staff-acceptance',
      role: 'STAFF',
    });

    const search = await request(app.getHttpServer())
      .get('/rooms?minCapacity=50&page=1&pageSize=5')
      .expect(200);

    expect(search.body.data.some((r: any) => r.room_id === room.room_id)).toBe(
      true,
    );

    await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-20',
        start_time: '09:00',
        end_time: '10:30',
        attendees: 25,
      })
      .expect(201);

    const stored = await prisma.booking.findFirst({
      where: {
        user_id: staff.id,
        room_id: room.room_id,
        booking_date: '2025-11-20',
      },
    });
    expect(stored).not.toBeNull();
  });

  it('Cancelling and re-booking (undo) frees the slot for the staff member', async () => {
    const room = await prisma.room.create({
      data: {
        name: 'ACPT 102',
        building: 'ACPT',
        capacity: 45,
        av_equipment: 'Screen',
        location: 'Acceptance Hall',
        url: 'http://example.com/acpt102',
      },
    });

    const staff = await prisma.user.create({
      data: {
        username: 'undo-staff',
        password: await bcrypt.hash('undo-pass', 10),
        email: 'undo-staff@uvic.ca',
        name: 'Undo Staff',
        role: 'STAFF',
      },
    });

    const booking = await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-21',
        start_time: '13:00',
        end_time: '14:00',
        attendees: 10,
      })
      .expect(201)
      .then((res) => res.body.data[0]);

    await request(app.getHttpServer())
      .post(`/staff/bookings/${booking.booking_id}/cancel`)
      .expect(200);

    const rebook = await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-21',
        start_time: '13:00',
        end_time: '14:00',
        attendees: 10,
      })
      .expect(201);

    expect(rebook.body.data).toHaveLength(1);
  });

  it('Registrar marks maintenance and blocks conflicting bookings', async () => {
    const room = await prisma.room.create({
      data: {
        name: 'ACPT 201',
        building: 'ACPT',
        capacity: 30,
        av_equipment: 'Whiteboard',
        location: 'Registrar Wing',
        url: 'http://example.com/acpt201',
      },
    });

    const registrar = await prisma.user.create({
      data: {
        username: 'registrar-acceptance',
        password: 'hashed',
        email: 'registrar-acceptance@uvic.ca',
        name: 'Registrar Acceptance',
        role: 'REGISTRAR',
      },
    });

    const staff = await prisma.user.create({
      data: {
        username: 'registrar-staff',
        password: 'hashed',
        email: 'registrar-staff@uvic.ca',
        name: 'Registrar Staff',
        role: 'STAFF',
      },
    });

    await request(app.getHttpServer())
      .post(`/registrar/rooms/${room.room_id}/maintenance`)
      .send({
        start: '2025-11-22T08:00:00.000Z',
        end: '2025-11-22T12:00:00.000Z',
        note: 'HVAC upgrade',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-22',
        start_time: '09:00',
        end_time: '10:00',
        attendees: 8,
      })
      .expect(409)
      .expect((res) => {
        expect(res.body.message).toContain('maintenance');
      });

    const windows = await request(app.getHttpServer())
      .get(`/registrar/rooms/${room.room_id}/maintenance`)
      .expect(200);

    expect(windows.body.data).toHaveLength(1);
    expect(windows.body.data[0]).toMatchObject({ note: 'HVAC upgrade' });

    const audit = await prisma.auditLog.findMany({
      where: { action: 'MAINTENANCE_CREATED' },
    });
    expect(audit).toHaveLength(1);
    expect(audit[0].actorId).toBeNull(); // no auth in tests; still recorded
  });

  it('Admin views audit log and system health', async () => {
    await request(app.getHttpServer()).get('/admin/health').expect(200);

    await request(app.getHttpServer())
      .post('/admin/config')
      .send({ key: 'acceptance.feature', value: 'on' })
      .expect(201);

    const audit = await request(app.getHttpServer())
      .get('/admin/audit')
      .expect(200);
    expect(Array.isArray(audit.body)).toBe(true);
    expect(
      audit.body.some((entry: any) => entry.action === 'CONFIG_UPDATED'),
    ).toBe(true);
  });
});
