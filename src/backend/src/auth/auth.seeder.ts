import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';

@Injectable()
export class AuthSeeder implements OnModuleInit {
  private readonly logger = new Logger(AuthSeeder.name);
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    const users = [
      {
        username: 'admin',
        password: 'admin123',
        email: 'admin@uvic.ca',
        name: 'Admin User',
        role: Role.ADMIN,
      },
      {
        username: 'staff_1',
        password: 'staff123',
        email: 'staff1@uvic.ca',
        name: 'Staff User 1',
        role: Role.STAFF,
      },
      {
        username: 'staff_2',
        password: 'staff123',
        email: 'staff2@uvic.ca',
        name: 'Staff User 2',
        role: Role.STAFF,
      },
      {
        username: 'registrar',
        password: 'registrar123',
        email: 'registrar@uvic.ca',
        name: 'Registrar User',
        role: Role.REGISTRAR,
      },
    ];
    for (const u of users) {
      const hashed = await bcrypt.hash(u.password, 10);
      await this.prisma.user.upsert({
        where: { username: u.username },
        update: {
          password: hashed,
          email: u.email,
          name: u.name,
          role: u.role,
        },
        create: {
          username: u.username,
          password: hashed,
          email: u.email,
          name: u.name,
          role: u.role,
        },
      });
    }
    this.logger.log('Seeded default users (idempotent)');
  }
}
