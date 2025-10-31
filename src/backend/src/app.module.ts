import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { AdminController } from './controllers/admin.controller';
import { RegistrarController } from './controllers/registrar.controller';
import { RoomsController } from './controllers/rooms.controller';
import { StaffController } from './controllers/staff.controller';

@Module({
  imports: [
    // make ConfigService global so JwtModule and others can inject it
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule,
    PrismaModule,
  ],
  controllers: [
    AdminController,
    RegistrarController,
    RoomsController,
    StaffController,
  ],
  providers: [],
})
export class AppModule {}
