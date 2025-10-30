import { BadRequestException, Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

type LoginDto = { username: string; password: string };

@Controller('auth')
export class AuthController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('login')
  async login(@Body() { username, password }: LoginDto) {
    if (!username || !password) throw new BadRequestException('Username and password required');

    const user = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, email: true, name: true, role: true, password: true },
    });
    if (!user?.password) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    const { password: _omit, ...safe } = user;
    return { user: safe };
  }
}