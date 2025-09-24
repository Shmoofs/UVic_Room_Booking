import { Controller, Get, Post, Body, Param, Inject } from '@nestjs/common';
import type { Redis } from 'ioredis';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @Inject('REDIS') private readonly redis: Redis,
  ) {}

  @Get('/api/health')
  getHello(): string {
    return this.appService.getHello();
  }

  @Post('/api/cache')
  async setCache(@Body() body: { key: string; value: string }) {
    await this.redis.set(body.key, body.value, 'EX', 3600);
    return { ok: true };
  }

  @Get('/api/cache/:key')
  async getCache(@Param('key') key: string) {
    const v = await this.redis.get(key);
    return v ?? '';
  }
}
