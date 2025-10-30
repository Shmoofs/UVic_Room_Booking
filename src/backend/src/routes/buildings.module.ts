import { Module } from '@nestjs/common';
import { BuildingsController } from '../controllers/buildings.controller';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [BuildingsController],
  providers: [PrismaService],
  exports: [PrismaService]
})
export class BuildingsModule {}