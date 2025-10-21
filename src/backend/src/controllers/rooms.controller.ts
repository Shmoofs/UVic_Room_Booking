import { Controller, Get, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type RoomQueryDto = {
  page?: number;
  pageSize?: number;
  minCapacity?: number;
  maxCapacity?: number;
  building?: string;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
};

@Controller('rooms')
export class RoomsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list(@Query() q: RoomQueryDto) {
    try {
      const page = Number(q.page) || 1;
      const pageSize = Number(q.pageSize) || 10;
      const skip = (page - 1) * pageSize;

      const where = {
        ...(q.building && { building: q.building }),
        ...(q.minCapacity && { capacity: { gte: Number(q.minCapacity) } }),
        ...(q.maxCapacity && { capacity: { lte: Number(q.maxCapacity) } }),
      };

      const [rooms, total] = await Promise.all([
        this.prisma.room.findMany({
          where,
          skip,
          take: pageSize,
          orderBy: {
            name: 'asc',
          },
        }),
        this.prisma.room.count({ where }),
      ]);

      // Updated response to include capacity
      return {
        data: rooms.map(room => ({
          room_id: room.room_id,
          name: room.name,
          building: room.building,
          capacity: room.capacity, // Added capacity field
        })),
        total,
        page,
        pageSize,
      };
    } catch (error) {
      console.error('Error fetching rooms:', error);
      throw error;
    }
  }
}
