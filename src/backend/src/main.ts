import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false, // Required for Better Auth
  });
  app.enableCors();
  await app.listen(process.env.PORT ?? 3001);
  console.log(`Server listening on http://localhost:3001`);
}
bootstrap();
