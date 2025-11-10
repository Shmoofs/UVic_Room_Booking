import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { ensureTestEnv, prepareTestDatabase, cleanupTestDatabase } from './test-utils';

describe('Rooms search (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    ensureTestEnv();
    prepareTestDatabase();3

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
    await prisma.booking.deleteMany();
    await prisma.room.deleteMany();
  });

  it('filters rooms by capacity range', async () => {
    await prisma.room.createMany({
      data: [
        { name: 'ECS 100', building: 'ECS', capacity: 30, av_equipment: 'Projector', location: 'Campus', url: '' },
        { name: 'ECS 200', building: 'ECS', capacity: 120, av_equipment: 'Projector', location: 'Campus', url: '' },
        { name: 'CLE A102', building: 'CLE', capacity: 80, av_equipment: 'Sound', location: 'Campus', url: '' },
      ],
    });

    const res = await request(app.getHttpServer())
      .get('/rooms?minCapacity=50&maxCapacity=100&page=1&pageSize=10')
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ name: 'CLE A102' });
    expect(res.body.total).toBe(1);
  });

  it('rejects invalid numeric filters', async () => {
    await request(app.getHttpServer()).get('/rooms?minCapacity=abc').expect(400);
  });
});

