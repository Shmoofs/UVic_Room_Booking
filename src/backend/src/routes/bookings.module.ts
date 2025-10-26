import { Module, Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { BookingsController } from '../controllers/bookings.controller';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
class BookingsBootstrapCleaner implements OnModuleInit {
  private readonly logger = new Logger(BookingsBootstrapCleaner.name);
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      const result = await this.prisma.booking.deleteMany({});
      this.logger.log(`Cleared ${result.count} booking(s) on startup`);
    } catch (err) {
      this.logger.error('Failed to clear bookings on startup', err as any);
    }
  }
}

@Module({
  controllers: [BookingsController],
  providers: [PrismaService, BookingsBootstrapCleaner],
  exports: [PrismaService],
})
export class BookingsModule {}