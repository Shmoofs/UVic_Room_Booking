import { BadRequestException, Body, Controller, Post, Get, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type CreateBookingDto = {
  user_id: string;
  room_id: number;
  booking_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  attendees: number;
  status?: string;
};

const isTime = (t?: string) => !!t && /^\d{2}:\d{2}$/.test(t);
const isDate = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);

@Controller('bookings')
export class BookingsController {
  constructor(private prisma: PrismaService) {}

  @Post()
  async create(@Body() b: CreateBookingDto) {
    // Validate date and time formats
    if (!isDate(b.booking_date) || !isTime(b.start_time) || !isTime(b.end_time)) {
      throw new BadRequestException('Invalid date or time format');
    }

    if (!(b.start_time < b.end_time)) {
      throw new BadRequestException('start_time must be before end_time');
    }

    // Check if room exists and has enough capacity
    const room = await this.prisma.room.findUnique({
      where: { room_id: b.room_id },
    });

    if (!room) {
      throw new BadRequestException('Room not found');
    }

    if (b.attendees > room.capacity) {
      throw new BadRequestException('Attendees exceed room capacity');
    }

    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: b.user_id },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    return this.prisma.$transaction(async (tx) => {
      // Check for booking conflicts
      const overlap = await tx.booking.findFirst({
        where: {
          room_id: b.room_id,
          booking_date: b.booking_date,
          status: {
            not: 'CANCELLED'
          },
          start_time: { lt: b.end_time },
          end_time: { gt: b.start_time },
        },
      });

      if (overlap) {
        throw new BadRequestException('Room already booked for this time slot');
      }

      // Create the booking
      return tx.booking.create({
        data: {
          user_id: b.user_id,
          room_id: b.room_id,
          booking_date: b.booking_date,
          start_time: b.start_time,
          end_time: b.end_time,
          attendees: b.attendees,
          status: b.status || 'PENDING',
        },
        include: {
          user: {
            select: {
              name: true,
              email: true
            }
          },
          room: true
        }
      });
    });
  }

  @Get()
  async list(
    @Query('user_id') userId?: string,
    @Query('status') status?: string,
    @Query('date') date?: string
  ) {
    try {
      const bookings = await this.prisma.booking.findMany({
        where: {
          ...(userId && { user_id: userId }),
          ...(status && { status }),
          ...(date && { booking_date: date }),
        },
        include: {
          user: {
            select: {
              name: true,
              email: true
            }
          },
          room: true
        },
        orderBy: {
          created_at: 'desc'
        }
      });

      return {
        data: bookings,
        total: bookings.length
      };
    } catch (error) {
      console.error('Error fetching bookings:', error);
      throw error;
    }
  }
}
