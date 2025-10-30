import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsController } from '../controllers/bookings.controller';
import { AuthController } from '../auth/auth.controller';
import { RoomsController } from '../controllers/rooms.controller';

@Module({
  controllers: [BookingsController, AuthController, RoomsController],
  providers: [PrismaService], // no bootstrap cleaner here
  exports: [PrismaService],
})
export class BookingsModule {}