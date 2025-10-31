import { Controller, Get, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /rooms
   * Query params:
   *  - page (default 1)
   *  - pageSize (default 10)
   *  - minCapacity (optional)
   *  - maxCapacity (optional)
   *
   * Returns { data: Room[], total, page, pageSize }
   */
  @Get()
  async list(
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '10',
    @Query('minCapacity') minCapacity?: string,
    @Query('maxCapacity') maxCapacity?: string,
  ) {
    const p = Math.max(1, parseInt(page, 10) || 1);
    const ps = Math.max(1, parseInt(pageSize, 10) || 10);
    const skip = (p - 1) * ps;
    const take = ps;

    const where: any = {};
    if (minCapacity && !Number.isNaN(Number(minCapacity))) {
      where.capacity = { ...(where.capacity ?? {}), gte: Number(minCapacity) };
    }
    if (maxCapacity && !Number.isNaN(Number(maxCapacity))) {
      where.capacity = { ...(where.capacity ?? {}), lte: Number(maxCapacity) };
    }

    const [data, total] = await Promise.all([
      this.prisma.room.findMany({
        where,
        skip,
        take,
        orderBy: { room_id: 'asc' },
      }),
      this.prisma.room.count({ where }),
    ]);

    return { data, total, page: p, pageSize: ps };
  }
}
