import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global pipes for validation
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));

  // CORS configuration
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true,
    allowedHeaders: [
      'Accept',
      'Authorization',
      'Content-Type',
      'X-Requested-With',
    ],
  });

  // Global prefix for all routes
  app.setGlobalPrefix('api');

  // Start server
  const port = process.env.PORT || 4000;
  await app.listen(port);
  
  console.log(`
    🚀 Server running on http://localhost:${port}
    📚 API Documentation: http://localhost:${port}/api
    🌍 Environment: ${process.env.NODE_ENV || 'development'}
  `);
}

bootstrap().catch((error) => {
  console.error('Server failed to start:', error);
  process.exit(1);
});