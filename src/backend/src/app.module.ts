import { Module } from '@nestjs/common';
import { BuildingsController } from './controllers/buildings.controller';
import { RoomsController } from './controllers/rooms.controller';
import { BookingsController } from './controllers/bookings.controller';
import { PrismaService } from './prisma/prisma.service';
import { PassportModule } from '@nestjs/passport';

@Module({
  imports: [
    PassportModule.register({ session: true }),
  ],
  controllers: [
    BuildingsController,
    RoomsController,
    BookingsController
  ],
  providers: [
    PrismaService
  ],
  exports: [PrismaService]
})
export class AppModule {}
