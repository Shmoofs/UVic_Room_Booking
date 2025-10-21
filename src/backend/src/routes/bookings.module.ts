import { Module } from '@nestjs/common';
import { BookingsController } from '../controllers/bookings.controller';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [BookingsController],
  providers: [PrismaService],
  exports: [PrismaService]
})
export class BookingsModule {}