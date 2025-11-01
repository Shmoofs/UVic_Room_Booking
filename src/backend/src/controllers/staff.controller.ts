import { Controller, Post, Body, HttpCode, HttpStatus, HttpException, Delete, Param } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Roles } from '../auth/roles.decorator';

@Controller('staff')
@Roles('STAFF')
export class StaffController {
  constructor(private readonly prisma: PrismaService) {}

  private timeToMinutes(t: string) {
    const parts = String(t || '').split(':').map((s) => Number(s));
    if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return NaN;
    return parts[0] * 60 + parts[1];
  }

  /**
   * POST /staff/bookings
   * Expect payload:
   * {
   *   user_id: number,
   *   room_id: number,
   *   days: string[] | string,   // dates like "2025-11-01"
   *   start_time: "HH:MM",
   *   end_time: "HH:MM",
   *   attendees?: number
   * }
   */
  @Post('bookings')
  @HttpCode(HttpStatus.CREATED)
  async createBooking(@Body() payload: any) {
    const { user_id, room_id, days, start_time, end_time, attendees } = payload || {};

    if (!room_id || !days || !start_time || !end_time) {
      throw new HttpException('Invalid payload', HttpStatus.BAD_REQUEST);
    }

    const daysArr = Array.isArray(days) ? days : [days];
    const startMin = this.timeToMinutes(start_time);
    const endMin = this.timeToMinutes(end_time);
    if (!Number.isFinite(startMin) || !Number.isFinite(endMin) || startMin >= endMin) {
      throw new HttpException('Invalid time range', HttpStatus.BAD_REQUEST);
    }

    try {
      // Transaction: check overlap per day then create the bookings
      const created = await this.prisma.$transaction(async (prisma) => {
        const results: any[] = [];

        for (const d of daysArr) {
          // Overlap condition: existing.start_time < new.end_time AND existing.end_time > new.start_time
          const conflict = await prisma.booking.findFirst({
            where: {
              room_id,
              booking_date: d,
              AND: [
                { start_time: { lt: end_time } },
                { end_time: { gt: start_time } },
              ],
            },
          });

          if (conflict) {
            // exact user-facing message
            throw new HttpException(
              'Room already reserved, please try another room or time',
              HttpStatus.CONFLICT,
            );
          }

          const savedBooking = await prisma.booking.create({
            data: {
              user_id: user_id ?? null,
              room_id,
              booking_date: d,
              start_time,
              end_time,
              attendees: attendees ?? 1,
              status: 'CONFIRMED',
            },
          });

          results.push(savedBooking);
        }

        return results;
      });

      return { data: created };
    } catch (err: any) {
      if (err instanceof HttpException) throw err;

      // Prisma unique constraint fallback (if you add one)
      if (err?.code === 'P2002') {
        throw new HttpException(
          'Room already reserved, please try another room or time',
          HttpStatus.CONFLICT,
        );
      }

      console.error('StaffController.createBooking error', err);
      throw new HttpException('Failed to create booking', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * DELETE /staff/bookings/:id
   * Delete a single booking by numeric id or string booking_id.
   */
  @Delete('bookings/:id')
  @HttpCode(HttpStatus.OK)
  async deleteBooking(@Param('id') id: string) {
    if (!id) throw new HttpException('Invalid booking id', HttpStatus.BAD_REQUEST);

    try {
      // attempt numeric id deletion first
      const numericId = Number(id);
      if (!Number.isNaN(numericId) && (this as any).prisma?.booking?.delete) {
        const deleted = await (this as any).prisma.booking.delete({ where: { id: numericId } });
        return { data: deleted };
      }

      // fallback: try deleting by booking_id field if exists
      if ((this as any).prisma?.booking?.delete) {
        const deleted = await (this as any).prisma.booking.delete({ where: { booking_id: id } });
        return { data: deleted };
      }
    } catch (err: any) {
      // Prisma "Record to delete does not exist" handling (P2025)
      if (err?.code === 'P2025' || /Record to delete does not exist/.test(String(err))) {
        throw new HttpException('Booking not found', HttpStatus.NOT_FOUND);
      }
      console.error('deleteBooking error', err);
      throw new HttpException('Failed to cancel booking', HttpStatus.INTERNAL_SERVER_ERROR);
    }

    // If Prisma not present, return success so frontend can update UI/localStorage
    return { data: { cancelled: id } };
  }

  /**
   * POST /staff/bookings/cancel
   * Body: { bookingIds: string[] }
   * Cancels multiple booking ids (useful for grouped bookings)
   */
  @Post('bookings/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelMultiple(@Body() body: { bookingIds?: string[] }) {
    const bookingIds = Array.isArray(body?.bookingIds) ? body.bookingIds : [];
    if (!bookingIds.length) throw new HttpException('No bookingIds provided', HttpStatus.BAD_REQUEST);

    try {
      if ((this as any).prisma?.booking?.deleteMany) {
        // try to delete using numeric ids when possible, otherwise by booking_id
        const numericIds = bookingIds.map((b) => Number(b)).filter((n) => !Number.isNaN(n));
        const stringIds = bookingIds.filter((b) => Number.isNaN(Number(b)));

        // delete numeric id records
        if (numericIds.length) {
          await (this as any).prisma.booking.deleteMany({ where: { id: { in: numericIds } } });
        }
        // delete string booking_id records (if schema has booking_id)
        if (stringIds.length) {
          await (this as any).prisma.booking.deleteMany({ where: { booking_id: { in: stringIds } } });
        }

        return { data: { cancelled: bookingIds } };
      }
    } catch (err: any) {
      console.error('cancelMultiple error', err);
      throw new HttpException('Failed to cancel bookings', HttpStatus.INTERNAL_SERVER_ERROR);
    }

    // Fallback success for non-Prisma environments
    return { data: { cancelled: bookingIds } };
  }

  /**
   * POST /staff/bookings/:id/cancel
   * Mark a booking as CANCELLED (by numeric id or booking_id).
   */
  @Post('bookings/:id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelBookingById(@Param('id') id: string) {
    if (!id) throw new HttpException('Invalid booking id', HttpStatus.BAD_REQUEST);

    try {
      const numericId = Number(id);

      // Attempt update by numeric id
      if (!Number.isNaN(numericId) && (this as any).prisma?.booking?.update) {
        const updated = await (this as any).prisma.booking.update({
          where: { booking_id: numericId },
          data: { status: 'CANCELLED' },
        });
        return { data: updated };
      }

      // Fallback: update by booking_id field if present
      if ((this as any).prisma?.booking?.update) {
        const updated = await (this as any).prisma.booking.update({
          where: { booking_id: id },
          data: { status: 'CANCELLED' },
        });
        return { data: updated };
      }
    } catch (err: any) {
      // Record not found
      if (err?.code === 'P2025' || /Record to update does not exist/.test(String(err))) {
        throw new HttpException('Booking not found', HttpStatus.NOT_FOUND);
      }
      console.error('cancelBookingById error', err);
      throw new HttpException('Failed to cancel booking', HttpStatus.INTERNAL_SERVER_ERROR);
    }

    // If Prisma not present, return success for UI flow
    return { data: { cancelled: id } };
  }
}