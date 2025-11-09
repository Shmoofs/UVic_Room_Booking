import {
  Get,
  Controller,
  Post,
  Body,
  Delete,
  Param,
  Patch,
  BadRequestException,
  HttpCode,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly prisma: PrismaService) {}

  // Generic bulk cancel (expects { ids: number[] } )
  @Post('cancel')
  @HttpCode(HttpStatus.OK)
  async bulkCancel(@Body() body: any) {
    const ids = Array.isArray(body?.ids)
      ? body.ids
          .map((v: any) => Number(v))
          .filter((v: number) => !Number.isNaN(v))
      : [];
    if (!ids.length) throw new BadRequestException('ids required');
    const res = await this.prisma.booking.deleteMany({
      where: { booking_id: { in: ids } },
    });
    return { deleted: res.count ?? 0 };
  }

  // Per-id DELETE fallback
  @Delete(':id')
  async deleteOne(@Param('id') id: string) {
    const bookingId = Number(id);
    if (Number.isNaN(bookingId)) throw new BadRequestException('invalid id');
    await this.prisma.booking.delete({ where: { booking_id: bookingId } });
    return { ok: true };
  }

  // Per-id PATCH cancel endpoint (keeps compatibility with frontend trying PATCH /bookings/:id/cancel)
  @Patch(':id/cancel')
  async patchCancel(@Param('id') id: string) {
    const bookingId = Number(id);
    if (Number.isNaN(bookingId)) throw new BadRequestException('invalid id');
    // Delete booking record so the slot becomes available again
    await this.prisma.booking.delete({ where: { booking_id: bookingId } });
    return { ok: true };
  }
}
