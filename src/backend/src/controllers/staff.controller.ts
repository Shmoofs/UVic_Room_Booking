import {
  Get,
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  HttpException,
  Delete,
  Param,
  Req, // <--- 1. IMPORTED Req
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Roles } from '../auth/roles.decorator';

@Controller('staff')
@Roles('STAFF')
export class StaffController {
  constructor(private readonly prisma: PrismaService) {}

  private timeToMinutes(t: string) {
    const parts = String(t || '')
      .split(':')
      .map((s) => Number(s));
    if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1]))
      return NaN;
    return parts[0] * 60 + parts[1];
  }

  /**
   * POST /staff/bookings
   * Expect payload:
   * {
   * user_id: number,
   * room_id: number,
   * days: string[] | string,   // dates like "2025-11-01"
   * start_time: "HH:MM",
   * end_time: "HH:MM",
   * attendees?: number
   * }
   */
  @Post('bookings')
  @HttpCode(HttpStatus.CREATED)
  async createBooking(@Body() payload: any, @Req() req: any) {
    // <--- 2. ADDED @Req
    const { user_id, room_id, days, start_time, end_time, attendees } =
      payload || {};

    if (!room_id || !days || !start_time || !end_time) {
      throw new HttpException('Invalid payload', HttpStatus.BAD_REQUEST);
    }

    const daysArr = Array.isArray(days) ? days : [days];
    const startMin = this.timeToMinutes(start_time);
    const endMin = this.timeToMinutes(end_time);
    if (
      !Number.isFinite(startMin) ||
      !Number.isFinite(endMin) ||
      startMin >= endMin
    ) {
      throw new HttpException('Invalid time range', HttpStatus.BAD_REQUEST);
    }

    try {
      const roomRecord = await this.prisma.room.findUnique({
        where: { room_id: room_id },
        select: { room_id: true, isMaintenance: true },
      });
      if (!roomRecord) {
        throw new HttpException('Room not found', HttpStatus.NOT_FOUND);
      }
      if (roomRecord.isMaintenance) {
        throw new HttpException(
          'Room is unavailable due to maintenance',
          HttpStatus.CONFLICT,
        );
      }

      // Transaction: check overlap per day then create the bookings
      const created = await this.prisma.$transaction(async (prisma) => {
        const results: any[] = [];

        for (const d of daysArr) {
          const slotStart = new Date(`${d}T${start_time}:00.000Z`);
          const slotEnd = new Date(`${d}T${end_time}:00.000Z`);

          const maintenanceConflict = await prisma.maintenanceWindow.findFirst({
            where: {
              roomId: room_id,
              start: { lt: slotEnd },
              end: { gt: slotStart },
            },
          });

          if (maintenanceConflict) {
            throw new HttpException(
              'Room is unavailable due to a scheduled maintenance window',
              HttpStatus.CONFLICT,
            );
          }

          // Overlap condition: existing.start_time < new.end_time AND existing.end_time > new.start_time
          const conflict = await prisma.booking.findFirst({
            where: {
              room_id,
              booking_date: d,
              status: { not: 'CANCELLED' },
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

      // --- 3. ADDED AUDIT LOG ---
      const actorId =
        req?.user?.userId != null
          ? String(req.user.userId)
          : req?.user?.id != null
            ? String(req.user.id)
            : null;

      await this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'BOOKING_CREATED_STAFF',
          target: String(room_id),
          metadata: {
            ...payload,
            createdBookingIds: created.map((b: any) => b.booking_id),
          },
        },
      });
      // --- END AUDIT LOG ---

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
      throw new HttpException(
        'Failed to create booking',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * DELETE /staff/bookings/:id
   * Delete a single booking by numeric id or string booking_id.
   */
  @Delete('bookings/:id')
  @HttpCode(HttpStatus.OK)
  async deleteBooking(@Param('id') id: string, @Req() req: any) {
    // <--- ADDED @Req
    if (!id)
      throw new HttpException('Invalid booking id', HttpStatus.BAD_REQUEST);

    // Get actorId for logging
    const actorId =
      req?.user?.userId != null
        ? String(req.user.userId)
        : req?.user?.id != null
          ? String(req.user.id)
          : null;

    try {
      let deleted: any = null;
      const numericId = Number(id);

      if (!Number.isNaN(numericId)) {
        // Attempt numeric id deletion
        deleted = await this.prisma.booking.delete({
          where: { booking_id: numericId },
        }); // <-- FIXED BUG (was 'id')
      } else {
        // Fallback: try deleting by string booking_id
        // This won't work if your booking_id is an Int, but kept for safety
        deleted = await this.prisma.booking.delete({
          where: { booking_id: id as any },
        });
      }

      // --- ADDED AUDIT LOG ---
      await this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'BOOKING_DELETED_STAFF',
          target: id,
          metadata: { deletedBooking: deleted },
        },
      });
      // --- END AUDIT LOG ---

      return { data: deleted };
    } catch (err: any) {
      // Prisma "Record to delete does not exist" handling (P2025)
      if (
        err?.code === 'P2025' ||
        /Record to delete does not exist/.test(String(err))
      ) {
        throw new HttpException('Booking not found', HttpStatus.NOT_FOUND);
      }
      console.error('deleteBooking error', err);
      throw new HttpException(
        'Failed to cancel booking',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * POST /staff/bookings/cancel
   * Body: { bookingIds: string[] }
   * Cancels multiple booking ids (useful for grouped bookings)
   */
  @Post('bookings/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelMultiple(
    @Body() body: { bookingIds?: string[] },
    @Req() req: any,
  ) {
    // <--- ADDED @Req
    const bookingIds = Array.isArray(body?.bookingIds) ? body.bookingIds : [];
    if (!bookingIds.length)
      throw new HttpException('No bookingIds provided', HttpStatus.BAD_REQUEST);

    // Get actorId for logging
    const actorId =
      req?.user?.userId != null
        ? String(req.user.userId)
        : req?.user?.id != null
          ? String(req.user.id)
          : null;

    try {
      // try to delete using numeric ids when possible
      const numericIds = bookingIds
        .map((b) => Number(b))
        .filter((n) => !Number.isNaN(n));

      // Note: your schema's booking_id is Int, so stringIds will likely be empty
      const stringIds = bookingIds.filter((b) => Number.isNaN(Number(b)));

      // delete numeric id records
      if (numericIds.length) {
        await this.prisma.booking.deleteMany({
          where: { booking_id: { in: numericIds } },
        }); // <-- FIXED BUG (was 'id')
      }
      // delete string booking_id records (if schema has booking_id)
      if (stringIds.length) {
        await this.prisma.booking.deleteMany({
          where: { booking_id: { in: stringIds as any } },
        });
      }

      // --- ADDED AUDIT LOG ---
      await this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'BOOKING_BULK_DELETE_STAFF',
          target: 'multiple',
          metadata: { bookingIds },
        },
      });
      // --- END AUDIT LOG ---

      return { data: { cancelled: bookingIds } };
    } catch (err: any) {
      console.error('cancelMultiple error', err);
      throw new HttpException(
        'Failed to cancel bookings',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * POST /staff/bookings/:id/cancel
   * Mark a booking as CANCELLED (by numeric id or booking_id).
   */
  @Post('bookings/:id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelBookingById(@Param('id') id: string, @Req() req: any) {
    // <--- ADDED @Req
    if (!id)
      throw new HttpException('Invalid booking id', HttpStatus.BAD_REQUEST);

    // Get actorId for logging
    const actorId =
      req?.user?.userId != null
        ? String(req.user.userId)
        : req?.user?.id != null
          ? String(req.user.id)
          : null;

    try {
      let updated: any = null;
      const numericId = Number(id);

      // Attempt update by numeric id
      if (!Number.isNaN(numericId)) {
        updated = await this.prisma.booking.update({
          where: { booking_id: numericId },
          data: { status: 'CANCELLED' },
        });
      } else {
        // Fallback: update by booking_id field if present (e.g., if it were a string)
        updated = await this.prisma.booking.update({
          where: { booking_id: id as any },
          data: { status: 'CANCELLED' },
        });
      }

      // --- ADDED AUDIT LOG ---
      await this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'BOOKING_CANCELLED_STAFF',
          target: id,
          metadata: { updatedBooking: updated },
        },
      });
      // --- END AUDIT LOG ---

      return { data: updated };
    } catch (err: any) {
      // Record not found
      if (
        err?.code === 'P2025' ||
        /Record to update does not exist/.test(String(err))
      ) {
        throw new HttpException('Booking not found', HttpStatus.NOT_FOUND);
      }
      console.error('cancelBookingById error', err);
      throw new HttpException(
        'Failed to cancel booking',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('bookings/user/:userId')
  @HttpCode(HttpStatus.OK)
  async getBookingsForUser(@Param('userId') userId: string) {
    if (!userId) {
      throw new HttpException('Missing userId', HttpStatus.BAD_REQUEST);
    }
    try {
      const bookings = await this.prisma.booking.findMany({
        where: { user_id: userId },
        orderBy: [{ booking_date: 'desc' }, { start_time: 'desc' }],
        include: { room: true },
      });
      return { data: bookings };
    } catch (err) {
      console.error('getBookingsForUser error', err);
      throw new HttpException(
        'Failed to fetch bookings',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
