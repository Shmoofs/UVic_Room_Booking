import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { ensureTestEnv, prepareTestDatabase, cleanupTestDatabase } from './test-utils';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { RolesGuard } from '../src/auth/roles.guard';

describe('Registrar & Admin flows (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    ensureTestEnv();
    prepareTestDatabase();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: any) => {
          const req = context.switchToHttp().getRequest();
          req.user = { role: 'ADMIN' };
          return true;
        },
      })
      .overrideGuard(RolesGuard)
      .useValue({
        canActivate: (context: any) => {
          const req = context.switchToHttp().getRequest();
          req.user = { role: 'ADMIN' };
          return true;
        },
      })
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
    await prisma.config.deleteMany();
  });

  it('updates room details and records an audit log', async () => {
    const room = await prisma.room.create({
      data: {
        name: 'ECS 258',
        building: 'ECS',
        capacity: 40,
        av_equipment: 'Projector',
        location: 'Engineering building',
        url: 'http://example.com/ecs258',
      },
    });

    const response = await request(app.getHttpServer())
      .put(`/registrar/rooms/${room.room_id}`)
      .send({ capacity: 55, isMaintenance: true })
      .expect(200);

    expect(response.body).toMatchObject({
      room_id: room.room_id,
      capacity: 55,
      isMaintenance: true,
    });

    const logs = await prisma.auditLog.findMany({
      where: { action: 'ROOM_UPDATED', target: String(room.room_id) },
    });

    expect(logs).toHaveLength(1);
    expect(logs[0].metadata).toMatchObject({
      before: { capacity: 40, isMaintenance: false },
      after: { capacity: 55, isMaintenance: true },
    });
  });

  it('creates, lists, and deletes maintenance windows', async () => {
    const room = await prisma.room.create({
      data: {
        name: 'DTB 110',
        building: 'DTB',
        capacity: 30,
        av_equipment: 'Whiteboard',
        location: 'Downtown',
        url: 'http://example.com/dtb110',
      },
    });

    const createRes = await request(app.getHttpServer())
      .post(`/registrar/rooms/${room.room_id}/maintenance`)
      .send({
        start: '2025-11-10T09:00:00.000Z',
        end: '2025-11-10T11:00:00.000Z',
        note: 'Projector repair',
      })
      .expect(201);

    const maintenanceId = createRes.body.id;
    expect(maintenanceId).toBeDefined();

    const staff = await prisma.user.create({
      data: {
        username: 'maintenance-staff',
        password: 'hashed',
        email: 'maintenance-staff@uvic.ca',
        name: 'Maintenance Staff',
        role: 'STAFF',
      },
    });

    await request(app.getHttpServer())
      .post('/staff/bookings')
      .send({
        user_id: staff.id,
        room_id: room.room_id,
        days: '2025-11-10',
        start_time: '09:30',
        end_time: '10:30',
        attendees: 5,
      })
      .expect(409)
      .expect(res => {
        expect(res.body.message).toContain('maintenance');
      });

    const listRes = await request(app.getHttpServer())
      .get(`/registrar/rooms/${room.room_id}/maintenance`)
      .expect(200);

    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0]).toMatchObject({
      id: maintenanceId,
      note: 'Projector repair',
    });

    await request(app.getHttpServer())
      .delete(`/registrar/maintenance/${maintenanceId}`)
      .expect(200);

    const remaining = await prisma.maintenanceWindow.count();
    expect(remaining).toBe(0);

    const audit = await prisma.auditLog.findMany({
      where: { action: 'MAINTENANCE_DELETED' },
    });
    expect(audit).toHaveLength(1);
    expect(audit[0].metadata).toMatchObject({
      maintenanceId,
      roomId: room.room_id,
    });
  });

  it('provides analytics for top rooms and daily bookings', async () => {
    const roomA = await prisma.room.create({
      data: {
        name: 'CLE 100',
        building: 'CLE',
        capacity: 100,
        av_equipment: 'Sound',
        location: 'Campus',
        url: 'http://example.com/cle100',
      },
    });
    const roomB = await prisma.room.create({
      data: {
        name: 'MAC 200',
        building: 'MAC',
        capacity: 50,
        av_equipment: 'Projector',
        location: 'Campus',
        url: 'http://example.com/mac200',
      },
    });

    const staff = await prisma.user.create({
      data: {
        username: 'staff-analytics',
        password: 'hashed',
        email: 'staff-analytics@uvic.ca',
        name: 'Staff Analytics',
        role: 'STAFF',
      },
    });

    await prisma.booking.createMany({
      data: [
        {
          user_id: staff.id,
          room_id: roomA.room_id,
          booking_date: '2025-11-01',
          start_time: '09:00',
          end_time: '10:00',
          attendees: 40,
          status: 'CONFIRMED',
        },
        {
          user_id: staff.id,
          room_id: roomA.room_id,
          booking_date: '2025-11-02',
          start_time: '10:00',
          end_time: '11:00',
          attendees: 35,
          status: 'CONFIRMED',
        },
        {
          user_id: staff.id,
          room_id: roomB.room_id,
          booking_date: '2025-11-01',
          start_time: '12:00',
          end_time: '13:00',
          attendees: 20,
          status: 'CONFIRMED',
        },
      ],
    });

    const topRooms = await request(app.getHttpServer())
      .get('/registrar/analytics/top-rooms?start=2025-11-01&end=2025-11-03&top=2')
      .expect(200);

    expect(topRooms.body.data[0]).toMatchObject({
      room_id: roomA.room_id,
      count: 2,
    });

    const daily = await request(app.getHttpServer())
      .get('/registrar/analytics/daily-bookings?start=2025-11-01&end=2025-11-03')
      .expect(200);

    expect(daily.body.data).toEqual([
      { date: '2025-11-01', totalBookings: 2 },
      { date: '2025-11-02', totalBookings: 1 },
    ]);
  });

  it('handles admin health check and config updates', async () => {
    const health = await request(app.getHttpServer()).get('/admin/health').expect(200);
    expect(health.body).toMatchObject({ ok: true, db: 'ok' });

    const configRes = await request(app.getHttpServer())
      .post('/admin/config')
      .send({ key: 'ui.theme', value: 'dark' })
      .expect(201);

    expect(configRes.body).toMatchObject({
      ok: true,
      config: { key: 'ui.theme', value: 'dark' },
    });

    const configs = await request(app.getHttpServer()).get('/admin/config').expect(200);
    expect(configs.body.data).toHaveLength(1);
    expect(configs.body.data[0]).toMatchObject({ key: 'ui.theme', value: 'dark' });

    const audit = await request(app.getHttpServer()).get('/admin/audit').expect(200);
    expect(Array.isArray(audit.body)).toBe(true);
    expect(audit.body[0]).toMatchObject({
      action: 'CONFIG_UPDATED',
      target: 'ui.theme',
    });
  });

  it('retrieves booking history filtered by status and room', async () => {
    const room = await prisma.room.create({
      data: {
        name: 'CLE 150',
        building: 'CLE',
        capacity: 150,
        av_equipment: 'Sound',
        location: 'Campus',
        url: '',
      },
    });

    const staff = await prisma.user.create({
      data: {
        username: 'history-staff',
        password: 'hashed',
        email: 'history-staff@uvic.ca',
        name: 'History Staff',
        role: 'STAFF',
      },
    });

    await prisma.booking.createMany({
      data: [
        {
          user_id: staff.id,
          room_id: room.room_id,
          booking_date: '2025-11-12',
          start_time: '08:00',
          end_time: '09:00',
          attendees: 20,
          status: 'CONFIRMED',
        },
        {
          user_id: staff.id,
          room_id: room.room_id,
          booking_date: '2025-11-13',
          start_time: '10:00',
          end_time: '11:00',
          attendees: 10,
          status: 'CANCELLED',
        },
      ],
    });

    const history = await request(app.getHttpServer())
      .get(`/registrar/bookings?status=CONFIRMED&roomId=${room.room_id}&per=5`)
      .expect(200);

    expect(history.body.data).toHaveLength(1);
    expect(history.body.data[0]).toMatchObject({
      booking_date: '2025-11-12',
      status: 'CONFIRMED',
    });
  });
});

