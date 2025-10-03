import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('buildings')
export class BuildingsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list() {
    const rows = await this.prisma.room.findMany({
      select: { building: true },
      distinct: ['building'],
      orderBy: { building: 'asc' },
    });
    // Always return [{ name: '...' }, ...]
    return rows.map((r) => ({ name: r.building }));
  }
}
