import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { ensureTestEnv, prepareTestDatabase, cleanupTestDatabase } from './test-utils';

describe('Performance smoke (e2e)', () => {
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
    await prisma.booking.deleteMany();
    await prisma.room.deleteMany();
  });

  it('returns room listings within 500ms for a typical request', async () => {
    const rooms: any[] = [];
    for (let i = 0; i < 60; i += 1) {
      rooms.push({
        name: `PERF ${i}`,
        building: 'PERF',
        capacity: 40 + (i % 20),
        av_equipment: 'Projector',
        location: 'Performance Hall',
        url: '',
      });
    }
    await prisma.room.createMany({ data: rooms });

    const start = Date.now();
    await request(app.getHttpServer())
      .get('/rooms?page=1&pageSize=20&minCapacity=20')
      .expect(200);
    const durationMs = Date.now() - start;

    expect(durationMs).toBeLessThan(500);
  });
});

