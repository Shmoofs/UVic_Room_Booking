import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { ensureTestEnv, prepareTestDatabase, cleanupTestDatabase } from './test-utils';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { RolesGuard } from '../src/auth/roles.guard';

describe('Schedule integrity (e2e)', () => {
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
          req.user = { role: 'REGISTRAR' };
          return true;
        },
      })
      .overrideGuard(RolesGuard)
      .useValue({
        canActivate: (context: any) => {
          const req = context.switchToHttp().getRequest();
          req.user = { role: 'REGISTRAR' };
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
    await prisma.booking.deleteMany();
    await prisma.room.deleteMany();
    await prisma.user.deleteMany();
  });

  const seedRoomsAndBooking = async () => {
    const largeRoom = await prisma.room.create({
      data: {
        name: 'ECS Large',
        building: 'ECS',
        capacity: 100,
        av_equipment: 'Projector',
        location: 'Engineering',
        url: 'http://example.com/ecs-large',
      },
    });

    const mediumRoom = await prisma.room.create({
      data: {
        name: 'ECS Medium',
        building: 'ECS',
        capacity: 40,
        av_equipment: 'Projector',
        location: 'Engineering',
        url: 'http://example.com/ecs-medium',
      },
    });

    const smallRoom = await prisma.room.create({
      data: {
        name: 'ECS Small',
        building: 'ECS',
        capacity: 20,
        av_equipment: 'Whiteboard',
        location: 'Engineering',
        url: 'http://example.com/ecs-small',
      },
    });

    const staff = await prisma.user.create({
      data: {
        username: 'staff-schedule',
        password: 'hashed',
        email: 'staff-schedule@uvic.ca',
        name: 'Staff Schedule',
        role: 'STAFF',
      },
    });

    const booking = await prisma.booking.create({
      data: {
        user_id: staff.id,
        room_id: largeRoom.room_id,
        booking_date: '2025-11-05',
        start_time: '09:00',
        end_time: '10:30',
        attendees: 15,
        status: 'CONFIRMED',
      },
    });

    return { largeRoom, mediumRoom, smallRoom, booking };
  };

  it('suggests moves during dry run to reduce wasted capacity', async () => {
    const { largeRoom, smallRoom, booking } = await seedRoomsAndBooking();

    const response = await request(app.getHttpServer())
      .post('/registrar/schedule/integrity')
      .send({ start: '2025-11-05', end: '2025-11-05' })
      .expect(201);

    expect(response.body).toMatchObject({
      dryRun: true,
      total: 1,
    });
    expect(response.body.proposedMoves[0]).toMatchObject({
      bookingId: booking.booking_id,
      fromRoomId: largeRoom.room_id,
      toRoomId: smallRoom.room_id,
    });
  });

  it('applies suggested moves when apply flag is set', async () => {
    const { mediumRoom, smallRoom, booking } = await seedRoomsAndBooking();

    // Occupy medium room to force reassignment into small room
    await prisma.booking.create({
      data: {
        user_id: booking.user_id,
        room_id: mediumRoom.room_id,
        booking_date: '2025-11-05',
        start_time: '09:00',
        end_time: '10:30',
        attendees: 25,
        status: 'CONFIRMED',
      },
    });

    const response = await request(app.getHttpServer())
      .post('/registrar/schedule/integrity?apply=true')
      .send({ start: '2025-11-05', end: '2025-11-05' })
      .expect(201);

    expect(response.body).toMatchObject({
      dryRun: false,
      applied: 1,
    });
    expect(response.body.moves[0]).toMatchObject({
      bookingId: booking.booking_id,
      toRoomId: smallRoom.room_id,
    });

    const updatedBooking = await prisma.booking.findUnique({
      where: { booking_id: booking.booking_id },
    });
    expect(updatedBooking?.room_id).toBe(smallRoom.room_id);

    const auditLogs = await prisma.auditLog.findMany({
      where: { action: 'BOOKING_REASSIGNED', target: String(booking.booking_id) },
    });
    expect(auditLogs).toHaveLength(1);
    expect(auditLogs[0].metadata).toMatchObject({
      fromRoomId: booking.room_id,
      toRoomId: smallRoom.room_id,
    });
  });
});

