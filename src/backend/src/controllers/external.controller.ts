import {
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ApiKeyGuard } from '../auth/api-key.guard';

type ExternalCreateBookingDto = {
  user_id?: string;
  room_id: number;
  booking_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  attendees?: number;
};

const isDate = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
const isTime = (t?: string) => !!t && /^\d{2}:\d{2}$/.test(t);

@Controller('external')
@UseGuards(ApiKeyGuard)
export class ExternalController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('bookings')
  async createBooking(@Body() payload: ExternalCreateBookingDto) {
    const { user_id, room_id, booking_date, start_time, end_time } =
      payload || ({} as ExternalCreateBookingDto);

    if (!room_id || !Number.isInteger(room_id)) {
      throw new HttpException('room_id required', HttpStatus.BAD_REQUEST);
    }
    if (!isDate(booking_date)) {
      throw new HttpException(
        'booking_date must be YYYY-MM-DD',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (!isTime(start_time) || !isTime(end_time)) {
      throw new HttpException(
        'start_time/end_time must be HH:mm',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (start_time >= end_time) {
      throw new HttpException('Invalid time range', HttpStatus.BAD_REQUEST);
    }

    try {
      const conflict = await this.prisma.booking.findFirst({
        where: {
          room_id,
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
          user_id: user_id ?? 'external',
          room_id,
          booking_date,
          start_time,
          end_time,
          attendees: Math.max(1, Number(payload.attendees || 1)),
          status: 'CONFIRMED',
        },
      });

      return { data: [saved] };
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      throw new HttpException(
        'Internal error',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
