import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import Redis from 'ioredis';

const redisProvider = {
  provide: 'REDIS',
  useFactory: () => {
    const url = process.env.REDIS_URL || 'redis://redis:6379';
    return new Redis(url);
  },
};

@Module({
  imports: [],
  controllers: [AppController],
  providers: [AppService, redisProvider],
})
export class AppModule {}
