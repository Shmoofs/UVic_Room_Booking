/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany();
  }

  async create(data: any) {
    // Ensure required fields exist
    const username: string =
      data?.username ??
      (data?.email ? data.email.split('@')[0] : `user_${Date.now()}`);

    const rawPassword: string = data?.password ?? 'changeme123';
    const password = await bcrypt.hash(rawPassword, 10);

    const payload = {
      ...data,
      username,
      password,
    };

    return this.prisma.user.create({ data: payload });
  }
}
