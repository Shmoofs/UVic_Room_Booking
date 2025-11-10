import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { Public } from './public.decorator';

type LoginDto = { username: string; password: string };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService, // inject AuthService
  ) {}

  @Public()
  @Post('login')
  async login(@Body() { username, password }: LoginDto) {
    if (!username || !password)
      throw new BadRequestException('Username and password required');

    const user = await this.prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        password: true,
      },
    });
    if (!user?.password) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _omit, ...safe } = user;
    // Sign JWT and return with user
    const token = await this.auth.signToken({ id: safe.id, role: safe.role });
    return { user: safe, token };
  }
}
