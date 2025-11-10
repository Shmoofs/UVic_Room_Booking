import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';

describe('MCP & External API (e2e)', () => {
  let app: INestApplication;
  const API_KEY = 'dev-key-123';

  beforeAll(async () => {
    process.env.API_KEYS = API_KEY; // ensure guard has a key during tests
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /mcp/tools returns 401 without key', async () => {
    await request(app.getHttpServer()).get('/mcp/tools').expect(401);
  });

  it('GET /mcp/tools returns tools with key', async () => {
    const res = await request(app.getHttpServer())
      .get('/mcp/tools')
      .set('x-api-key', API_KEY)
      .expect(200);
    expect(Array.isArray(res.body?.tools)).toBe(true);
  });

  it('POST /external/bookings returns 401 without key', async () => {
    await request(app.getHttpServer())
      .post('/external/bookings')
      .send({})
      .expect(401);
  });
});


