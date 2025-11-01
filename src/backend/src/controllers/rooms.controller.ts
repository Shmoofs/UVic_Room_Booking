import { Controller, Get, Query, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /rooms
   * Supports:
   *  - minCapacity (optional)
   *  - maxCapacity (optional)
   *  - page (optional, default 1)
   *  - pageSize (optional, default 10, capped at 100)
   *
   * Returns { data: Room[], total, page, pageSize }
   */
  @Get()
  async list(
    @Query('minCapacity') minCapacity?: string,
    @Query('maxCapacity') maxCapacity?: string,
    @Query('page') pageQ?: string,
    @Query('pageSize') pageSizeQ?: string,
  ) {
    const page = Math.max(1, Number(pageQ ?? 1));
    const pageSizeRaw = Number(pageSizeQ ?? 10);
    const pageSize = Math.min(Math.max(Number.isFinite(pageSizeRaw) ? pageSizeRaw : 10, 1), 100);

    // validate numeric query params
    const min = minCapacity !== undefined ? Number(minCapacity) : undefined;
    const max = maxCapacity !== undefined ? Number(maxCapacity) : undefined;
    if (minCapacity !== undefined && Number.isNaN(min)) throw new BadRequestException('minCapacity must be a number');
    if (maxCapacity !== undefined && Number.isNaN(max)) throw new BadRequestException('maxCapacity must be a number');

    // Build prisma where clause preserving existing min/max capacity filtering logic
    const where: any = {};
    if (min !== undefined || max !== undefined) {
      where.capacity = {};
      if (min !== undefined) where.capacity.gte = min;
      if (max !== undefined) where.capacity.lte = max;
    }

    // count total matching rooms
    const total = await this.prisma.room.count({ where });

    // fetch paginated rooms using skip/take
    const rooms = await this.prisma.room.findMany({
      where,
      orderBy: { room_id: 'asc' }, // stable ordering to avoid duplicates across pages
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return { data: rooms, total, page, pageSize };
  }
}
