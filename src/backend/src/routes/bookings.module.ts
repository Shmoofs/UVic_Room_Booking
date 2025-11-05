import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsController } from '../controllers/bookings.controller';
import { RoomsController } from '../controllers/rooms.controller';
import { AuthController } from '../auth/auth.controller';
import { AdminController } from '../controllers/admin.controller';
import { StaffController } from '../controllers/staff.controller'; // <-- 1. IMPORT IT

@Module({
  controllers: [
    BookingsController,
    RoomsController,
    AuthController,
    AdminController,
    StaffController, // <-- 2. ADD IT HERE
  ],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class BookingsModule {}