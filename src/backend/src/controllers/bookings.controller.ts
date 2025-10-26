import { BadRequestException, Body, Controller, Post, Get, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

type CreateBookingDto = {
  user_id: string | number;
  room_id: number;
  booking_date: string; // YYYY-MM-DD
  start_time: string;   // HH:mm or HH:mm:ss
  end_time: string;     // HH:mm or HH:mm:ss
  attendees: number;
  status?: string;
};

type CreateByDaysDto = {
  user_id: string | number;
  room_id: number;
  days: string[];       // e.g., ["Monday","Tuesday"]
  start_time: string;   // HH:mm or HH:mm:ss
  end_time: string;     // HH:mm or HH:mm:ss
  attendees?: number;
  status?: string;
  start_from?: string;  // optional anchor YYYY-MM-DD (defaults to today)
};

type BookingWithRelations = Prisma.BookingGetPayload<{
  include: {
    user: { select: { name: true, email: true } };
    room: true;
  };
}>;

const isTime = (t?: string) => !!t && /^\d{2}:\d{2}(:\d{2})?$/.test(t); // HH:mm or HH:mm:ss
const isDate = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
const toHHMM = (t: string) => t.slice(0, 5); // normalize to HH:mm (lex compare-safe)

const DAY_TO_INDEX: Record<string, number> = {
  Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6,
};

function nextDateForDow(from: Date, targetDow: number): string {
  const delta = (targetDow + 7 - from.getDay()) % 7;
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + delta);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Resolve a usable user id inside a transaction:
// 1) Use provided id if it exists
// 2) Else use any existing user
// 3) Else create a Guest user
async function resolveUserId(
  tx: Prisma.TransactionClient,
  incoming?: string | number
): Promise<string> {
  if (incoming !== undefined && incoming !== null && incoming !== '') {
    const candidate = String(incoming);
    const found = await tx.user.findUnique({ where: { id: candidate }, select: { id: true } });
    if (found) return found.id;
  }
  const anyUser = await tx.user.findFirst({ select: { id: true } });
  if (anyUser) return anyUser.id;

  const guest = await tx.user.create({
    data: {
      name: 'Guest',
      email: `guest+${Date.now()}@example.com`,
      // role defaults per schema
    },
    select: { id: true },
  });
  return guest.id;
}

@Controller('bookings')
export class BookingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async createBooking(@Body() body: any) {
    if (Array.isArray(body?.days) && body.days.length > 0) {
      return this.createByDays(body as CreateByDaysDto);
    }
    return this.createSingle(body as CreateBookingDto);
  }

  private async createSingle(b: CreateBookingDto): Promise<BookingWithRelations> {
    const room_id = Number(b.room_id);
    const booking_date = b.booking_date;
    const start_time = toHHMM(b.start_time || '');
    const end_time = toHHMM(b.end_time || '');
    const attendees = Number.isFinite(b.attendees as any) ? Number(b.attendees) : 1;
    const status = b.status || 'PENDING';

    if (!room_id || !booking_date || !start_time || !end_time) {
      throw new BadRequestException('Missing required fields');
    }
    if (!isDate(booking_date) || !isTime(b.start_time) || !isTime(b.end_time)) {
      throw new BadRequestException('Invalid date or time format');
    }
    if (!(start_time < end_time)) {
      throw new BadRequestException('start_time must be before end_time');
    }

    const room = await this.prisma.room.findUnique({ where: { room_id } });
    if (!room) throw new BadRequestException('Room not found');
    if (attendees > room.capacity) throw new BadRequestException('Attendees exceed room capacity');

    return this.prisma.$transaction(async (tx) => {
      const user_id = await resolveUserId(tx, b.user_id);

      const overlap = await tx.booking.findFirst({
        where: {
          room_id,
          booking_date,
          status: { not: 'CANCELLED' },
          start_time: { lt: end_time },
          end_time: { gt: start_time },
        },
      });
      if (overlap) throw new BadRequestException('Room already booked for this time slot');

      return tx.booking.create({
        data: {
          user_id,
          room_id,
          booking_date,
          start_time,
          end_time,
          attendees,
          status,
        },
        include: {
          user: { select: { name: true, email: true } },
          room: true,
        },
      });
    });
  }

  private async createByDays(b: CreateByDaysDto): Promise<{ data: BookingWithRelations[]; total: number }> {
    const room_id = Number(b.room_id);
    const start_time = toHHMM(b.start_time || '');
    const end_time = toHHMM(b.end_time || '');
    const attendees = Number.isFinite(b.attendees as any) ? Number(b.attendees) : 1;
    const status = b.status || 'PENDING';

    if (!room_id || !Array.isArray(b.days) || b.days.length === 0 || !start_time || !end_time) {
      throw new BadRequestException('Missing required fields');
    }
    if (!isTime(b.start_time) || !isTime(b.end_time)) {
      throw new BadRequestException('Invalid date or time format');
    }
    if (!(start_time < end_time)) {
      throw new BadRequestException('start_time must be before end_time');
    }

    const room = await this.prisma.room.findUnique({ where: { room_id } });
    if (!room) throw new BadRequestException('Room not found');
    if (attendees > room.capacity) throw new BadRequestException('Attendees exceed room capacity');

    const anchor = b.start_from && isDate(b.start_from)
      ? new Date(`${b.start_from}T00:00:00`)
      : new Date();

    const bookingDates: string[] = b.days.map((day) => {
      const dow = DAY_TO_INDEX[day];
      if (dow == null) throw new BadRequestException(`Invalid day: ${day}`);
      return nextDateForDow(anchor, dow);
    });

    return this.prisma.$transaction(async (tx) => {
      const user_id = await resolveUserId(tx, b.user_id);

      const created: BookingWithRelations[] = [];
      for (const booking_date of bookingDates) {
        const overlap = await tx.booking.findFirst({
          where: {
            room_id,
            booking_date,
            status: { not: 'CANCELLED' },
            start_time: { lt: end_time },
            end_time: { gt: start_time },
          },
        });
        if (overlap) {
          throw new BadRequestException(`Room already booked for ${booking_date} ${start_time}-${end_time}`);
        }

        const createdBooking = await tx.booking.create({
          data: {
            user_id,
            room_id,
            booking_date,
            start_time,
            end_time,
            attendees,
            status,
          },
          include: {
            user: { select: { name: true, email: true } },
            room: true,
          },
        });
        created.push(createdBooking);
      }
      return { data: created, total: created.length };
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
          user: { select: { name: true, email: true } },
          room: true,
        },
        orderBy: { created_at: 'desc' },
      });

      return { data: bookings, total: bookings.length };
    } catch (error) {
      console.error('Error fetching bookings:', error);
      throw error;
    }
  }
}
