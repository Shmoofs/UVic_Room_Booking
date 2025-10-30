import { Module } from '@nestjs/common';
import { BookingsModule } from './routes/bookings.module';

@Module({
  imports: [BookingsModule],
})
export class AppModule {}
