import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type McpExecuteRequest = {
  name: string;
  arguments?: Record<string, any>;
};

export type McpExecuteResponse = {
  ok: boolean;
  result?: any;
  error?: { message: string };
};

const isDate = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
const isTime = (t?: string) => !!t && /^\d{2}:\d{2}$/.test(t);

@Injectable()
export class McpService {
  constructor(private readonly prisma: PrismaService) {}

  listTools() {
    return {
      tools: [
        {
          name: 'check_availability',
          description: 'Check if a room is available for a time range.',
          inputSchema: {
            type: 'object',
            required: ['room_id', 'booking_date', 'start_time', 'end_time'],
            properties: {
              room_id: { type: 'integer' },
              booking_date: { type: 'string' },
              start_time: { type: 'string' },
              end_time: { type: 'string' },
            },
          },
        },
        {
          name: 'book_room',
          description: 'Create a booking if available.',
          inputSchema: {
            type: 'object',
            required: ['room_id', 'booking_date', 'start_time', 'end_time'],
            properties: {
              room_id: { type: 'integer' },
              booking_date: { type: 'string' },
              start_time: { type: 'string' },
              end_time: { type: 'string' },
              attendees: { type: 'integer', minimum: 1 },
              user_id: { type: 'string' },
            },
          },
        },
      ],
    };
  }

  async execute(req: McpExecuteRequest): Promise<McpExecuteResponse> {
    try {
      switch (req.name) {
        case 'check_availability':
          return {
            ok: true,
            result: await this.checkAvailability(req.arguments || {}),
          };
        case 'book_room':
          return { ok: true, result: await this.bookRoom(req.arguments || {}) };
        default:
          return { ok: false, error: { message: 'Unknown tool' } };
      }
    } catch (e: any) {
      return { ok: false, error: { message: e?.message || 'Execution error' } };
    }
  }

  private async checkAvailability(args: Record<string, any>) {
    const { room_id, booking_date, start_time, end_time } = args;
    if (
      !room_id ||
      !isDate(booking_date) ||
      !isTime(start_time) ||
      !isTime(end_time)
    ) {
      throw new HttpException('Invalid arguments', HttpStatus.BAD_REQUEST);
    }
    if (start_time >= end_time) {
      throw new HttpException('Invalid time range', HttpStatus.BAD_REQUEST);
    }
    const conflict = await this.prisma.booking.findFirst({
      where: {
        room_id: Number(room_id),
        booking_date,
        AND: [
          { start_time: { lt: end_time } },
          { end_time: { gt: start_time } },
        ],
      },
    });
    return { available: !conflict };
  }

  private async bookRoom(args: Record<string, any>) {
    const { user_id, room_id, booking_date, start_time, end_time } = args;
    const attendees = Math.max(1, Number(args?.attendees || 1));
    if (
      !room_id ||
      !isDate(booking_date) ||
      !isTime(start_time) ||
      !isTime(end_time)
    ) {
      throw new HttpException('Invalid arguments', HttpStatus.BAD_REQUEST);
    }
    if (start_time >= end_time) {
      throw new HttpException('Invalid time range', HttpStatus.BAD_REQUEST);
    }

    const conflict = await this.prisma.booking.findFirst({
      where: {
        room_id: Number(room_id),
        booking_date,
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

    const saved = await this.prisma.booking.create({
      data: {
        user_id: user_id ?? 'agent',
        room_id: Number(room_id),
        booking_date,
        start_time,
        end_time,
        attendees,
        status: 'CONFIRMED',
      },
    });
    return { data: [saved] };
  }
}
