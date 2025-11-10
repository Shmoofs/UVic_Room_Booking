import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  // Sign a JWT with { userId, role }
  async signToken(user: { id: string | number; role: Role }) {
    return this.jwt.signAsync({ userId: user.id, role: user.role });
  }

  // Optional: validate user and return safe user + token
  async validateUser(username: string, password: string) {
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
    const token = await this.signToken({ id: safe.id, role: safe.role });
    return { user: safe, token };
  }
}
