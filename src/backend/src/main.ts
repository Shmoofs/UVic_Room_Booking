/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { PrismaClient } from '@prisma/client';
import { ExpressAuth } from '@auth/express';
import GitHub from '@auth/core/providers/github';
import { PrismaAdapter } from '@auth/prisma-adapter';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(cookieParser());

  app.enableCors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:3000',
    credentials: true,
  });

  const prisma = new PrismaClient();
  await prisma.$connect();

  app.use(
    '/auth',
    ExpressAuth({
      // Required settings
      secret: process.env.AUTH_SECRET,
      adapter: PrismaAdapter(prisma),
      // trustHost ensures correct callback URL processing behind proxies/containers
      trustHost: true,
      // Store sessions in DB (works well for multi-instance later)
      session: { strategy: 'database' },
      providers: [
        GitHub({
          clientId: process.env.GITHUB_ID!,
          clientSecret: process.env.GITHUB_SECRET!,
        }),
      ],
    }),
  );

  await app.listen(
    process.env.PORT ? Number(process.env.PORT) : 4000,
    '0.0.0.0',
  );
}
bootstrap();
