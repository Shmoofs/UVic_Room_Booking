import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { AppModule } from '../src/app.module';
import {
  ensureTestEnv,
  prepareTestDatabase,
  cleanupTestDatabase,
} from './test-utils';
import { Role } from '@prisma/client';

describe('AuthController (e2e)', () => {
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

    await prisma.user.deleteMany({ where: { username: 'staff-e2e' } });

    const hashed = await bcrypt.hash('staff-pass', 10);
    await prisma.user.create({
      data: {
        username: 'staff-e2e',
        password: hashed,
        email: 'staff-e2e@uvic.ca',
        name: 'Staff Test',
        role: Role.STAFF,
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
    cleanupTestDatabase();
  });

  it('authenticates valid credentials and returns a token', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'staff-e2e', password: 'staff-pass' })
      .expect(201);

    expect(res.body.token).toBeDefined();
    expect(res.body.user).toMatchObject({
      username: 'staff-e2e',
      email: 'staff-e2e@uvic.ca',
      role: 'STAFF',
    });
  });

  it('rejects invalid credentials', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'staff-e2e', password: 'wrong-pass' })
      .expect(401);

    expect(res.body.message).toContain('Invalid credentials');
  });
});
