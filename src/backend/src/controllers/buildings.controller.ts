import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('buildings')
export class BuildingsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list() {
    try {
      // Get unique buildings from the Room table
      const rooms = await this.prisma.room.findMany({
        select: {
          building: true,
        },
        distinct: ['building'],
        orderBy: {
          building: 'asc',
        },
      });

      // Format response to match frontend expectations
      // Frontend expects array of {name: string}
      return {
        data: rooms.map((room) => ({
          name: room.building,
        })),
        total: rooms.length,
      };
    } catch (error) {
      console.error('Error fetching buildings:', error);
      throw error;
    }
  }
}
