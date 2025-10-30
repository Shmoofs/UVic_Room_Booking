import { BadRequestException, Body, Controller, Post, Get, Query, Delete, Param } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';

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

type ConflictInfo = { booking_date: string; start_time: string; end_time: string };
type ConflictResponse = { conflict: true; message: string; conflicts: ConflictInfo[] };
type CreateByDaysResponse = { data: BookingWithRelations[]; total: number; conflicts?: ConflictInfo[] };

// Accept HH:mm or HH:mm:ss
const isTime = (t?: string) => !!t && /^\d{2}:\d{2}(:\d{2})?$/.test(t);
// Accept YYYY-MM-DD
const isDate = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
// Normalize to HH:mm with zero-padding
const toHHMM = (t: string) => {
  const [h = '00', m = '00'] = (t || '').split(':');
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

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

  const hashed = await bcrypt.hash('guest', 10);
  const guest = await tx.user.create({
    data: {
      name: 'Guest',
      email: `guest+${Date.now()}@example.com`,
      username: `guest_${Date.now()}`,
      password: hashed,
      role: 'USER',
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

  // Return Booking or a non-error conflict response
  private async createSingle(b: CreateBookingDto): Promise<BookingWithRelations | ConflictResponse> {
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

      // If overlap, return a friendly conflict response (HTTP 200)
      const overlap = await tx.booking.findFirst({
        where: {
          room_id,
          booking_date,
          status: { not: 'CANCELLED' },
          start_time: { lt: end_time },
          end_time: { gt: start_time },
        },
        select: { booking_date: true, start_time: true, end_time: true },
      });
      if (overlap) {
        return {
          conflict: true,
          message: `Room not available for ${booking_date} ${start_time}-${end_time}`,
          conflicts: [{ booking_date, start_time, end_time }],
        };
      }

      return tx.booking.create({
        data: { user_id, room_id, booking_date, start_time, end_time, attendees, status },
        include: { user: { select: { name: true, email: true } }, room: true },
      });
    });
  }

  // Create what’s available and return conflicts (no error throw)
  private async createByDays(b: CreateByDaysDto): Promise<CreateByDaysResponse> {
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

      // Find conflicts across all requested dates
      const conflictsRaw = await tx.booking.findMany({
        where: {
          room_id,
          booking_date: { in: bookingDates },
          status: { not: 'CANCELLED' },
          start_time: { lt: end_time },
          end_time: { gt: start_time },
        },
        select: { booking_date: true, start_time: true, end_time: true },
      });

      const conflictDates = new Set(conflictsRaw.map(c => c.booking_date));
      const conflicts: ConflictInfo[] = Array.from(conflictDates).map(date => ({
        booking_date: date,
        start_time,
        end_time,
      }));

      // Create only non-conflicting dates
      const toCreateDates = bookingDates.filter(d => !conflictDates.has(d));

      const created: BookingWithRelations[] = [];
      for (const booking_date of toCreateDates) {
        const createdOne = await tx.booking.create({
          data: { user_id, room_id, booking_date, start_time, end_time, attendees, status },
          include: { user: { select: { name: true, email: true } }, room: true },
        });
        created.push(createdOne);
      }

      return { data: created, total: created.length, ...(conflicts.length ? { conflicts } : {}) };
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
        include: { user: { select: { name: true, email: true } }, room: true },
        orderBy: { created_at: 'desc' },
      });

      return { data: bookings, total: bookings.length };
    } catch (error) {
      console.error('Error fetching bookings:', error);
      throw error;
    }
  }

  // Add this new endpoint to clear all bookings
  @Delete('clear')
  async clearAllBookings() {
    try {
      const result = await this.prisma.booking.deleteMany({});
      return { success: true, cleared: result.count };
    } catch (error) {
      console.error('Failed to clear bookings:', error);
      throw new BadRequestException('Failed to clear bookings');
    }
  }

  // Delete a single booking by ID
  @Delete(':id')
  async deleteBooking(@Param('id') id: string) {
    try {
      await this.prisma.booking.delete({
        where: { booking_id: Number(id) },
      });
      return { success: true, deleted: id };
    } catch (error) {
      console.error('Failed to delete booking:', error);
      throw new BadRequestException('Failed to delete booking');
    }
  }

  // Bulk cancel by multiple IDs
  @Post('cancel')
  async cancelBookings(@Body() body: { ids: Array<string | number> }) {
    try {
      const ids = (body.ids || []).map(id => Number(id)).filter(n => !isNaN(n));
      const result = await this.prisma.booking.deleteMany({
        where: { booking_id: { in: ids } },
      });
      return { success: true, deleted: result.count };
    } catch (error) {
      console.error('Failed to cancel bookings:', error);
      throw new BadRequestException('Failed to cancel bookings');
    }
  }
}
