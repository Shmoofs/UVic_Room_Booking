import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  HttpException,
  Delete,
  Param,
  Req,
  Get,
  Query,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Roles } from '../auth/roles.decorator';
import { Prisma } from '@prisma/client';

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
   * GET /staff/rooms
   * Gets rooms, now with filtering for capacity and building codes.
   */
  @Get('rooms')
  @HttpCode(HttpStatus.OK)
  async getRooms(
    // --- HERE ARE THE FIXES ---
    @Query('page') pageStr: string = '1',
    @Query('pageSize') pageSizeStr: string = '10',
    @Query('minCapacity') minCapStr: string = '', // Changed from ?: string
    @Query('maxCapacity') maxCapStr: string = '', // Changed from ?: string
    @Query('building') buildings?: string | string[],
    // --- END OF FIXES ---
  ) {
    const page = Number.parseInt(pageStr, 10) || 1;
    const pageSize = Number.parseInt(pageSizeStr, 10) || 10;
    const skip = (page - 1) * pageSize;

    const where: Prisma.RoomWhereInput = {};
    const filters: Prisma.RoomWhereInput[] = [];

    // This logic is now safe, as minCapStr is guaranteed to be a string
    const minCapacity = Number.parseInt(minCapStr, 10);
    const maxCapacity = Number.parseInt(maxCapStr, 10);

    if (!Number.isNaN(minCapacity) && minCapacity > 0) {
      filters.push({ capacity: { gte: minCapacity } });
    }
    if (!Number.isNaN(maxCapacity) && maxCapacity > 0) {
      filters.push({ capacity: { lte: maxCapacity } });
    }

    // Building Code Filter
    let buildingCodes: string[] = [];
    if (Array.isArray(buildings)) {
      buildingCodes = buildings;
    } else if (typeof buildings === 'string' && buildings) {
      buildingCodes = [buildings];
    }

    if (buildingCodes.length > 0) {
      filters.push({
        OR: buildingCodes.map((code) => ({
          name: { startsWith: code },
        })),
      });
    }

    if (filters.length > 0) {
      where.AND = filters;
    }

    try {
      const [rooms, total] = await this.prisma.$transaction([
        this.prisma.room.findMany({
          where,
          skip,
          take: pageSize,
          orderBy: { name: 'asc' },
        }),
        this.prisma.room.count({ where }),
      ]);

      return { data: rooms, total, page, pageSize };
    } catch (err: any) {
      console.error('StaffController.getRooms error', err);
      throw new HttpException('Failed to fetch rooms', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * GET /staff/rooms/buildings
   * (This function is unchanged and correct)
   */
  @Get('rooms/buildings')
  @HttpCode(HttpStatus.OK)
  async getBuildings() {
    try {
      const buildingData: { code: string }[] = await this.prisma.$queryRaw(
        Prisma.sql`SELECT DISTINCT(SUBSTR(name, 1, 3)) as code FROM "Room" WHERE LENGTH(name) >= 3 ORDER BY code`,
      );
      return buildingData.map((b) => b.code);
    } catch (err: any) {
      console.error('StaffController.getBuildings error', err);
      if (err.message.includes('relation "Room" does not exist')) {
        throw new HttpException('Database table name mismatch. Check "Room" in staff.controller.ts.', HttpStatus.INTERNAL_SERVER_ERROR);
      }
      throw new HttpException('Failed to fetch buildings', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * POST /staff/bookings
   * (This function is unchanged)
   */
  @Post('bookings')
  @HttpCode(HttpStatus.CREATED)
  async createBooking(@Body() payload: any, @Req() req: any) {
    // ... (all your existing createBooking logic is correct)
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
      const created = await this.prisma.$transaction(async (prisma) => {
        const results: any[] = [];
        for (const d of daysArr) {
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
      return { data: created };
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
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
   * (This function is unchanged)
   */
  @Delete('bookings/:id')
  @HttpCode(HttpStatus.OK)
  async deleteBooking(@Param('id') id: string, @Req() req: any) {
    // ... (all your existing deleteBooking logic is correct)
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
        deleted = await this.prisma.booking.delete({ where: { booking_id: numericId } });
      } else {
        deleted = await this.prisma.booking.delete({ where: { booking_id: id as any } });
      }
      await this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'BOOKING_DELETED_STAFF',
          target: id,
          metadata: { deletedBooking: deleted },
        },
      });
      return { data: deleted };
    } catch (err: any) {
      if (err?.code === 'P2025' || /Record to delete does not exist/.test(String(err))) {
        throw new HttpException('Booking not found', HttpStatus.NOT_FOUND);
      }
      console.error('deleteBooking error', err);
      throw new HttpException('Failed to cancel booking', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * POST /staff/bookings/cancel
   * (This function is unchanged)
   */
  @Post('bookings/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelMultiple(@Body() body: { bookingIds?: string[] }, @Req() req: any) {
    // ... (all your existing cancelMultiple logic is correct)
    const bookingIds = Array.isArray(body?.bookingIds) ? body.bookingIds : [];
    if (!bookingIds.length) throw new HttpException('No bookingIds provided', HttpStatus.BAD_REQUEST);
    const actorId =
      req?.user?.userId != null
        ? String(req.user.userId)
        : req?.user?.id != null
        ? String(req.user.id)
        : null;
    try {
      const numericIds = bookingIds.map((b) => Number(b)).filter((n) => !Number.isNaN(n));
      const stringIds = bookingIds.filter((b) => Number.isNaN(Number(b)));
      if (numericIds.length) {
        await this.prisma.booking.deleteMany({ where: { booking_id: { in: numericIds } } });
      }
      if (stringIds.length) {
        await this.prisma.booking.deleteMany({ where: { booking_id: { in: stringIds as any } } });
      }
      await this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'BOOKING_BULK_DELETE_STAFF',
          target: 'multiple',
          metadata: { bookingIds },
        },
      });
      return { data: { cancelled: bookingIds } };
    } catch (err: any) {
      console.error('cancelMultiple error', err);
      throw new HttpException('Failed to cancel bookings', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * POST /staff/bookings/:id/cancel
   * (This function is unchanged)
   */
  @Post('bookings/:id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelBookingById(@Param('id') id: string, @Req() req: any) {
    // ... (all your existing cancelBookingById logic is correct)
    const actorId =
      req?.user?.userId != null
        ? String(req.user.userId)
        : req?.user?.id != null
        ? String(req.user.id)
        : null;
    try {
      let updated: any = null;
      const numericId = Number(id);
      if (!Number.isNaN(numericId)) {
        updated = await this.prisma.booking.update({
          where: { booking_id: numericId },
          data: { status: 'CANCELLED' },
        });
      } else {
        updated = await this.prisma.booking.update({
          where: { booking_id: id as any },
          data: { status: 'CANCELLED' },
        });
      }
      await this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'BOOKING_CANCELLED_STAFF',
          target: id,
          metadata: { updatedBooking: updated },
        },
      });
      return { data: updated };
    } catch (err: any) {
      if (err?.code === 'P2025' || /Record to update does not exist/.test(String(err))) {
        throw new HttpException('Booking not found', HttpStatus.NOT_FOUND);
      }
      console.error('cancelBookingById error', err);
      throw new HttpException('Failed to cancel booking', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}