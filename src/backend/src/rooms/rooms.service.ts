/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaginatedRooms, RoomQueryDto } from './dto';

const isTime = (t?: string) => !!t && /^\d{2}:\d{2}$/.test(t);
const isDate = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);

@Injectable()
export class RoomsService {
  constructor(private prisma: PrismaService) {}

  async list(q: RoomQueryDto): Promise<PaginatedRooms> {
    const page = Math.max(1, Number(q.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(q.pageSize) || 10));
    const buildingNames = q.buildings
      ? q.buildings
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

    const where: any = {
      AND: [
        q.minCapacity ? { capacity: { gte: Number(q.minCapacity) } } : {},
        q.maxCapacity ? { capacity: { lte: Number(q.maxCapacity) } } : {},
        buildingNames?.length ? { building: { in: buildingNames } } : {},
      ],
    };

    const [total, rooms] = await this.prisma.$transaction([
      this.prisma.room.count({ where }),
      this.prisma.room.findMany({
        where,
        orderBy: [{ name: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include:
          isDate(q.date) && isTime(q.start) && isTime(q.end)
            ? {
                bookings: {
                  where: {
                    booking_date: q.date!,
                    start_time: { lt: q.end! },
                    end_time: { gt: q.start! },
                  },
                  select: { booking_id: true },
                },
              }
            : { bookings: false },
      }),
    ]);

    const availabilityCheck =
      isDate(q.date) && isTime(q.start) && isTime(q.end);

    const data = rooms.map((r) => ({
      room_id: r.room_id,
      name: r.name,
      building: r.building,
      capacity: r.capacity,
      available: availabilityCheck ? r.bookings.length === 0 : true,
    }));

    return { data, total, page, pageSize };
  }
}
