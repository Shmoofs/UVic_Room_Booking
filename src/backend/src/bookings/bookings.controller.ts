import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type CreateBookingDto = {
  user_id: string;
  room_id: number;
  booking_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  attendees?: number;
};

const isTime = (t?: string) => !!t && /^\d{2}:\d{2}$/.test(t);
const isDate = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);

@Controller('bookings')
export class BookingsController {
  constructor(private prisma: PrismaService) {}

  @Post()
  async create(@Body() b: CreateBookingDto) {
    if (!isDate(b.booking_date) || !isTime(b.start_time) || !isTime(b.end_time))
      throw new BadRequestException('Invalid date or time format');

    if (!(b.start_time < b.end_time))
      throw new BadRequestException('start_time must be before end_time');

    const room = await this.prisma.room.findUnique({
      where: { room_id: b.room_id },
    });
    if (!room) throw new BadRequestException('Room not found');
    if (b.attendees && b.attendees > room.capacity)
      throw new BadRequestException('Attendees exceed capacity');

    return this.prisma.$transaction(async (tx) => {
      const overlap = await tx.booking.findFirst({
        where: {
          room_id: b.room_id,
          booking_date: b.booking_date,
          start_time: { lt: b.end_time },
          end_time: { gt: b.start_time },
        },
        select: { booking_id: true },
      });
      if (overlap) throw new BadRequestException('Room already booked');

      return tx.booking.create({
        data: {
          user_id: Number(b.user_id),
	  room_id: b.room_id,
          booking_date: b.booking_date,
          start_time: b.start_time,
          end_time: b.end_time,
          attendees: b.attendees ?? 1,
        },
      });
    });
  }
}
