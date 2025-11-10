import {
  Controller,
  Get,
  UseGuards,
  Query,
  Post,
  Put,
  Delete,
  Param,
  ParseIntPipe,
  Body,
  BadRequestException,
  NotFoundException,
  Req,
  Patch,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
// allow both REGISTRAR and STAFF to access registrar routes
import { RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

@Controller('registrar')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('REGISTRAR', 'STAFF')
export class RegistrarController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('overview')
  overview() {
    return { ok: true };
  }

  @Get('rooms')
  async listRooms(@Query('building') building?: string) {
    const where = building ? { building } : {};
    const data = await this.prisma.room.findMany({
      where,
      select: {
        room_id: true,
        name: true,
        building: true,
        capacity: true,
        isMaintenance: true,
      },
      orderBy: [{ building: 'asc' }, { name: 'asc' }],
    });
    return { data };
  }

  @Put('rooms/:id')
  async updateRoom(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { capacity?: number; isMaintenance?: boolean },
    @Req() req: any,
  ) {
    const updates: Partial<{ capacity: number; isMaintenance: boolean }> = {};

    if (body.capacity !== undefined) {
      if (!Number.isInteger(body.capacity) || body.capacity <= 0) {
        throw new BadRequestException('capacity must be a positive integer');
      }
      updates.capacity = body.capacity;
    }
    if (body.isMaintenance !== undefined) {
      if (typeof body.isMaintenance !== 'boolean') {
        throw new BadRequestException('isMaintenance must be a boolean');
      }
      updates.isMaintenance = body.isMaintenance;
    }
    if (Object.keys(updates).length === 0) {
      throw new BadRequestException('No valid fields to update');
    }

    const before = await this.prisma.room.findUnique({
      where: { room_id: id },
      select: {
        room_id: true,
        name: true,
        building: true,
        capacity: true,
        isMaintenance: true,
      },
    });
    if (!before) throw new NotFoundException('Room not found');

    const updated = await this.prisma.room.update({
      where: { room_id: id },
      data: updates,
      select: {
        room_id: true,
        name: true,
        building: true,
        capacity: true,
        isMaintenance: true,
      },
    });

    // Audit log
    const actorId =
      req?.user?.userId != null
        ? String(req.user.userId)
        : req?.user?.id != null
          ? String(req.user.id)
          : null;

    await this.prisma.auditLog.create({
      data: {
        actorId,
        action: 'ROOM_UPDATED',
        target: String(id),
        metadata: {
          before: {
            capacity: before.capacity,
            isMaintenance: before.isMaintenance,
          },
          after: {
            capacity: updated.capacity,
            isMaintenance: updated.isMaintenance,
          },
        },
      },
    });

    return updated;
  }

  @Post('rooms/:id/maintenance')
  async createMaintenanceWindow(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { start: string; end: string; note?: string },
    @Req() req: any,
  ) {
    const { start, end, note } = body || {};
    if (!start || !end) {
      throw new BadRequestException(
        'start and end are required (ISO date strings)',
      );
    }

    const startAt = new Date(start);
    const endAt = new Date(end);
    if (isNaN(startAt.getTime()) || isNaN(endAt.getTime())) {
      throw new BadRequestException('start/end must be valid ISO datetimes');
    }
    if (!(startAt < endAt)) {
      throw new BadRequestException('start must be before end');
    }

    // Ensure room exists
    const room = await this.prisma.room.findUnique({
      where: { room_id: id },
      select: { room_id: true, name: true, building: true },
    });
    if (!room) throw new NotFoundException('Room not found');

    const createdBy =
      req?.user?.userId != null
        ? String(req.user.userId)
        : req?.user?.id != null
          ? String(req.user.id)
          : null;

    const window = await this.prisma.maintenanceWindow.create({
      data: {
        roomId: id,
        start: startAt,
        end: endAt,
        note: note ?? null,
        createdBy,
      },
    });

    // Audit log
    await this.prisma.auditLog.create({
      data: {
        actorId: createdBy,
        action: 'MAINTENANCE_CREATED',
        target: String(id), // target the room
        metadata: {
          maintenanceId: window.id,
          start: startAt.toISOString(),
          end: endAt.toISOString(),
          note: note ?? null,
        },
      },
    });

    return window;
  }

  // List maintenance windows for a room
  @Get('rooms/:id/maintenance')
  async listMaintenanceWindows(@Param('id', ParseIntPipe) id: number) {
    // Ensure room exists
    const room = await this.prisma.room.findUnique({
      where: { room_id: id },
      select: { room_id: true },
    });
    if (!room) throw new NotFoundException('Room not found');

    const windows = await this.prisma.maintenanceWindow.findMany({
      where: { roomId: id },
      orderBy: { start: 'asc' },
      select: {
        id: true,
        roomId: true,
        start: true,
        end: true,
        note: true,
        createdBy: true,
        createdAt: true,
      },
    });

    return { data: windows };
  }

  // Delete a maintenance window and audit
  @Delete('maintenance/:mwId')
  async deleteMaintenanceWindow(@Param('mwId') mwId: string, @Req() req: any) {
    if (!mwId || typeof mwId !== 'string') {
      throw new BadRequestException('Invalid maintenance window id');
    }

    // Load before delete for audit details
    const existing = await this.prisma.maintenanceWindow.findUnique({
      where: { id: mwId },
      select: {
        id: true,
        roomId: true,
        start: true,
        end: true,
        note: true,
        createdBy: true,
      },
    });
    if (!existing) throw new NotFoundException('Maintenance window not found');

    await this.prisma.maintenanceWindow.delete({ where: { id: mwId } });

    // Actor from JWT
    const actorId =
      req?.user?.userId != null
        ? String(req.user.userId)
        : req?.user?.id != null
          ? String(req.user.id)
          : null;

    // Audit: MAINTENANCE_DELETED
    await this.prisma.auditLog.create({
      data: {
        actorId,
        action: 'MAINTENANCE_DELETED',
        target: String(existing.roomId), // target the room; include mw id in metadata
        metadata: {
          maintenanceId: existing.id,
          roomId: existing.roomId,
          start: existing.start,
          end: existing.end,
          note: existing.note ?? null,
          createdBy: existing.createdBy ?? null,
        },
      },
    });

    return { ok: true, deleted: mwId };
  }

  /**
   * NEW ENDPOINT (CORRECTED)
   * Gets a unique, sorted list of all building codes
   * by extracting the first 3 chars from the room 'name'.
   */
  @Get('rooms/buildings') // Correct Path: /registrar/rooms/buildings
  async getBuildingCodes() {
    // 1. Get all distinct room names
    const rooms = await this.prisma.room.findMany({
      select: {
        name: true,
      },
      distinct: ['name'],
    });

    // 2. Extract first 3 chars from each name
    const codes = rooms.map((room) => room.name.substring(0, 3));

    // 3. Get unique codes and sort them
    const uniqueCodes = [...new Set(codes)];
    uniqueCodes.sort();

    // 4. Return the list
    return uniqueCodes;
  }

  @Get('bookings')
  async listBookings(
    @Query()
    q: {
      status?: string;
      roomId?: string;
      page?: string;
      per?: string;
    },
  ) {
    const page = Math.max(1, parseInt(q.page ?? '1', 10) || 1);
    const per = Math.min(100, Math.max(1, parseInt(q.per ?? '20', 10) || 20));
    const skip = (page - 1) * per;

    const where: any = {};
    if (q.status) where.status = q.status;
    if (q.roomId && !Number.isNaN(parseInt(q.roomId, 10))) {
      where.room_id = parseInt(q.roomId, 10);
    }

    const [data, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        skip,
        take: per,
        orderBy: [{ booking_date: 'asc' }, { start_time: 'asc' }],
        include: {
          user: {
            select: { id: true, username: true, email: true, role: true },
          },
          room: true,
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return { data, page, per, total };
  }

  @Patch('bookings/:id/status')
  async updateBookingStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: { status: 'APPROVED' | 'CANCELLED' | 'BLOCKED'; reason?: string },
    @Req() req: any,
  ) {
    const { status, reason } = body || {};
    const allowed = ['APPROVED', 'CANCELLED', 'BLOCKED'] as const;
    if (!status || !allowed.includes(status)) {
      throw new BadRequestException(
        `status must be one of: ${allowed.join(', ')}`,
      );
    }

    const before = await this.prisma.booking.findUnique({
      where: { booking_id: id },
      select: { booking_id: true, status: true, cancellation_reason: true },
    });
    if (!before) throw new NotFoundException('Booking not found');

    const data: any = { status };
    if (typeof reason !== 'undefined') data.cancellation_reason = reason;

    const updated = await this.prisma.booking.update({
      where: { booking_id: id },
      data,
      select: {
        booking_id: true,
        user_id: true,
        room_id: true,
        booking_date: true,
        start_time: true,
        end_time: true,
        attendees: true,
        status: true,
        cancellation_reason: true,
      },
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
        action: 'BOOKING_STATUS_UPDATED',
        target: String(id),
        metadata: {
          previousStatus: before.status,
          nextStatus: updated.status,
          reason: typeof reason !== 'undefined' ? reason : null,
        },
      },
    });

    return updated;
  }

  // ***** START: NEW ENDPOINT *****
  @Get('users')
  async listUsers() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        blocked: true,
      },
      orderBy: {
        username: 'asc',
      },
    });
    return { data: users };
  }
  // ***** END: NEW ENDPOINT *****

  @Post('users/:id/block')
  async blockUser(
    @Param('id') id: string,
    @Body() body: { reason?: string },
    @Req() req: any,
  ) {
    const { reason } = body || {};

    const before = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        blocked: true,
      },
    });
    if (!before) throw new NotFoundException('User not found');

    if (before.blocked) {
      // Idempotent: still write an audit entry for traceability, but do not change data
      const actorId =
        req?.user?.userId != null
          ? String(req.user.userId)
          : req?.user?.id != null
            ? String(req.user.id)
            : null;

      await this.prisma.auditLog.create({
        data: {
          actorId,
          action: 'USER_BLOCKED',
          target: String(before.id),
          metadata: {
            alreadyBlocked: true,
            reason: typeof reason !== 'undefined' ? reason : null,
          },
        },
      });

      return { ok: true, user: before };
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { blocked: true },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        blocked: true,
      },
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
        action: 'USER_BLOCKED',
        target: String(id),
        metadata: {
          previous: { blocked: before.blocked },
          after: { blocked: updated.blocked },
          reason: typeof reason !== 'undefined' ? reason : null,
        },
      },
    });

    return { ok: true, user: updated };
  }

  @Get('analytics/top-rooms')
  async topRooms(
    @Query()
    q: {
      start?: string; // YYYY-MM-DD
      end?: string; // YYYY-MM-DD
      top?: string; // default 5
    },
  ) {
    const isDateStr = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

    const where: any = {};
    const booking_date: Record<string, string> = {};
    if (q.start) {
      if (!isDateStr(q.start))
        throw new BadRequestException('start must be YYYY-MM-DD');
      booking_date.gte = q.start;
    }
    if (q.end) {
      if (!isDateStr(q.end))
        throw new BadRequestException('end must be YYYY-MM-DD');
      booking_date.lte = q.end;
    }
    if (Object.keys(booking_date).length) where.booking_date = booking_date;

    const top = Math.min(50, Math.max(1, parseInt(q.top ?? '5', 10) || 5));

    // Group bookings by room_id within optional date range
    const grouped = await this.prisma.booking.groupBy({
      by: ['room_id'],
      _count: { _all: true },
      where,
    });

    // Sort by count desc and take top N
    const topGroups = grouped
      .sort((a, b) => b._count._all - a._count._all)
      .slice(0, top);

    if (topGroups.length === 0) return { data: [] };

    const roomIds = topGroups.map((g) => g.room_id);
    const rooms = await this.prisma.room.findMany({
      where: { room_id: { in: roomIds } },
      select: {
        room_id: true,
        name: true,
        building: true,
        capacity: true,
        isMaintenance: true,
      },
    });
    const roomMap = new Map(rooms.map((r) => [r.room_id, r]));

    const data = topGroups.map((g) => {
      const r = roomMap.get(g.room_id);
      return {
        room_id: g.room_id,
        name: r?.name ?? 'Unknown',
        building: r?.building ?? 'Unknown',
        capacity: r?.capacity ?? null,
        isMaintenance: r?.isMaintenance ?? false,
        count: g._count._all,
      };
    });

    return { data, start: q.start ?? null, end: q.end ?? null, top };
  }

  @Get('analytics/daily-bookings')
  async dailyBookings(
    @Query()
    q: {
      start?: string; // YYYY-MM-DD
      end?: string; // YYYY-MM-DD
    },
  ) {
    const isDateStr = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

    const where: any = {};
    const booking_date: Record<string, string> = {};

    if (q.start) {
      if (!isDateStr(q.start))
        throw new BadRequestException('start must be YYYY-MM-DD');
      booking_date.gte = q.start;
    }
    if (q.end) {
      if (!isDateStr(q.end))
        throw new BadRequestException('end must be YYYY-MM-DD');
      booking_date.lte = q.end;
    }
    if (Object.keys(booking_date).length) where.booking_date = booking_date;

    const grouped = await this.prisma.booking.groupBy({
      by: ['booking_date'],
      _count: { _all: true },
      where,
    });

    const data = grouped
      .sort((a, b) => a.booking_date.localeCompare(b.booking_date))
      .map((g) => ({
        date: g.booking_date,
        totalBookings: g._count._all,
      }));

    return { data, start: q.start ?? null, end: q.end ?? null };
  }

  @Post('schedule/integrity')
  async suggestScheduleIntegrity(
    @Body()
    body: {
      start: string; // YYYY-MM-DD
      end: string; // YYYY-MM-DD
      dryRun?: boolean;
      apply?: boolean; // optional body toggle
    },
    @Req() req: any,
    @Query('apply') applyParam?: string, // also support ?apply=true
  ) {
    const { start, end } = body || {};
    const apply = applyParam === 'true' || body?.apply === true;
    const dryRun = !apply; // apply takes precedence over dryRun

    const isDateStr = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
    if (!isDateStr(start) || !isDateStr(end)) {
      throw new BadRequestException(
        'start and end are required in YYYY-MM-DD format',
      );
    }
    if (start > end) throw new BadRequestException('start must be <= end');

    // Load rooms (exclude rooms flagged as maintenance for placement)
    const rooms = await this.prisma.room.findMany({
      select: {
        room_id: true,
        capacity: true,
        isMaintenance: true,
        name: true,
        building: true,
      },
    });
    const roomsUsable = rooms.filter((r) => !r.isMaintenance);
    const roomMap = new Map(rooms.map((r) => [r.room_id, r]));

    // Load bookings within date range (ignore CANCELLED)
    const bookings = await this.prisma.booking.findMany({
      where: {
        booking_date: { gte: start, lte: end },
        status: { not: 'CANCELLED' },
      },
      select: {
        booking_id: true,
        user_id: true,
        room_id: true,
        booking_date: true,
        start_time: true,
        end_time: true,
        attendees: true,
        status: true,
      },
      orderBy: [
        { booking_date: 'asc' },
        { start_time: 'asc' },
        { end_time: 'asc' },
      ],
    });

    // Group bookings by exact timeslot (date + start + end)
    const keyFor = (b: any) =>
      `${b.booking_date}|${b.start_time}|${b.end_time}`;
    const bySlot = new Map<string, typeof bookings>();
    for (const b of bookings) {
      const k = keyFor(b);
      if (!bySlot.has(k)) bySlot.set(k, []);
      bySlot.get(k)!.push(b);
    }

    const proposedMoves: Array<{
      bookingId: number;
      fromRoomId: number;
      toRoomId: number;
      reason: string;
    }> = [];

    // For each slot, try to move under-utilized bookings to smaller suitable free rooms
    for (const [slotKey, slotBookings] of bySlot.entries()) {
      const occupied = new Set(slotBookings.map((b) => b.room_id));
      const sorted = [...slotBookings].sort(
        (a, b) => (a.attendees ?? 0) - (b.attendees ?? 0),
      );
      const reserved = new Set<number>();

      for (const b of sorted) {
        const currentRoom = roomMap.get(b.room_id);
        if (!currentRoom) continue;

        const attendees = Math.max(1, Number(b.attendees ?? 1));
        const currentCap = Number(currentRoom.capacity ?? 0);
        if (!currentCap || attendees > currentCap) continue;

        const candidates = roomsUsable
          .filter(
            (r) =>
              r.room_id !== b.room_id &&
              !occupied.has(r.room_id) &&
              !reserved.has(r.room_id) &&
              Number(r.capacity ?? 0) >= attendees &&
              Number(r.capacity ?? 0) < currentCap,
          )
          .sort((r1, r2) => Number(r1.capacity) - Number(r2.capacity));

        if (candidates.length === 0) continue;

        const best = candidates[0];
        const savedSeats = currentCap - Number(best.capacity);
        if (savedSeats <= 0) continue;

        reserved.add(best.room_id);
        const reason = `Reduce wasted capacity: ${attendees}/${currentCap} -> ${attendees}/${best.capacity} for ${slotKey.replace(/\|/g, ' ')}`;

        proposedMoves.push({
          bookingId: b.booking_id,
          fromRoomId: b.room_id,
          toRoomId: best.room_id,
          reason,
        });
      }
    }

    // If dry run or nothing to move, return proposals
    if (dryRun || proposedMoves.length === 0) {
      return { dryRun: true, proposedMoves, total: proposedMoves.length };
    }

    // Apply reassignment within a transaction and write BOOKING_REASSIGNED audit logs
    const actorId =
      req?.user?.userId != null
        ? String(req.user.userId)
        : req?.user?.id != null
          ? String(req.user.id)
          : null;

    const applied = await this.prisma.$transaction(async (tx) => {
      const appliedMoves: typeof proposedMoves = [];
      for (const m of proposedMoves) {
        // Reload booking to confirm and get timeslot
        const b = await tx.booking.findUnique({
          where: { booking_id: m.bookingId },
          select: {
            booking_id: true,
            booking_date: true,
            start_time: true,
            end_time: true,
            room_id: true,
            attendees: true,
          },
        });
        if (!b) continue;

        // Ensure destination room free at that timeslot
        const conflict = await tx.booking.findFirst({
          where: {
            room_id: m.toRoomId,
            booking_date: b.booking_date,
            status: { not: 'CANCELLED' },
            start_time: { lt: b.end_time },
            end_time: { gt: b.start_time },
          },
          select: { booking_id: true },
        });
        if (conflict) continue;

        // Update booking room
        await tx.booking.update({
          where: { booking_id: m.bookingId },
          data: { room_id: m.toRoomId },
        });

        // Audit as BOOKING_REASSIGNED
        await tx.auditLog.create({
          data: {
            actorId,
            action: 'BOOKING_REASSIGNED',
            target: String(m.bookingId),
            metadata: {
              fromRoomId: m.fromRoomId,
              toRoomId: m.toRoomId,
              booking_date: b.booking_date,
              start_time: b.start_time,
              end_time: b.end_time,
              attendees: b.attendees,
              reason: m.reason,
            },
          },
        });

        appliedMoves.push(m);
      }
      return appliedMoves;
    });

    return { dryRun: false, applied: applied.length, moves: applied };
  }
}
