import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { auth } from './utils/auth'; // Better Auth instance
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { PrismaModule } from './prisma/prisma.module';
import { UserModule } from './user/user.module';
import { PrismaService } from './prisma/prisma.service';
import { RoomsController } from './rooms/rooms.controller';
import { RoomsService } from './rooms/rooms.service';
import { BuildingsController } from './buildings/buildings.controller';
import { BookingsController } from './bookings/bookings.controller';

@Module({
  imports: [AuthModule.forRoot(auth), PrismaModule, UserModule],
  controllers: [
    AppController,
    RoomsController,
    BuildingsController,
    BookingsController,
  ],
  providers: [AppService, PrismaService, RoomsService],
})
export class AppModule {}
