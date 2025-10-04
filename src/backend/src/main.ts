import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Enable CORS for your frontend
  app.enableCors({
    origin: 'http://localhost:3000', // Your frontend URL
    credentials: true
  });
  
  await app.listen(3001); // Use port 3001 instead of 3000
  console.log(`Backend running on http://localhost:3001`);
}
bootstrap();