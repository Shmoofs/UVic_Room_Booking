import { Module } from '@nestjs/common';
import { RoomsController } from '../controllers/rooms.controller';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [RoomsController],
  providers: [PrismaService],
  exports: [PrismaService]
})
export class RoomsModule {}