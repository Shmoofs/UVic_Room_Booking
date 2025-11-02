import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsController } from '../controllers/bookings.controller';
import { RoomsController } from '../controllers/rooms.controller';
import { AuthController } from '../auth/auth.controller';
import { AdminController } from '../controllers/admin.controller';

@Module({
  controllers: [BookingsController, RoomsController, AuthController, AdminController],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class BookingsModule {}