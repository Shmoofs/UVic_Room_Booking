import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

type SetConfigDto = { key: string; value: any };

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  async health() {
    let dbOk = false;
    let dbError: string | undefined;

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbOk = true;
    } catch (error: any) {
      dbOk = false;
      dbError = error?.message || 'Database check failed';
    }

    return {
      ok: dbOk,
      db: dbOk ? 'ok' : 'error',
      db_error: dbError,
      timestamp: new Date().toISOString(),
      uptime: typeof process.uptime === 'function' ? process.uptime() : null,
      version: process.env.npm_package_version || null,
    };
  }

  @Get('config')
  async listConfigs() {
    const configs = await this.prisma.config.findMany({
      orderBy: { key: 'asc' },
    });
    return { data: configs };
  }

  @Post('config')
  async setConfig(@Body() { key, value }: SetConfigDto, @Req() req: any) {
    if (!key) throw new BadRequestException('key is required');

    const before = await this.prisma.config.findUnique({ where: { key } }).catch(() => null);

    const updated = await this.prisma.config.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });

    const actorId = req?.user?.userId ? String(req.user.userId) : null;

    await this.prisma.auditLog.create({
      data: {
        actorId,
        action: 'CONFIG_UPDATED',
        target: key,
        metadata: { previous: before?.value ?? null, next: value },
      },
    });

    return { ok: true, config: updated };
  }

  @Get('audit')
  async getAuditLogs(
    @Query()
    q: {
      action?: string;
      actorId?: string;
      target?: string;
      start?: string; // ISO date/time
      end?: string;   // ISO date/time
      take?: string;  // optional limit override
    },
  ) {
    const where: any = {};

    if (q?.action) where.action = q.action;
    if (q?.actorId) where.actorId = q.actorId;

    if (q?.target) {
      where.target = { contains: q.target, mode: 'insensitive' };
    }

    const createdAt: Record<string, Date> = {};
    if (q?.start && !Number.isNaN(Date.parse(q.start))) {
      createdAt.gte = new Date(q.start);
    }
    if (q?.end && !Number.isNaN(Date.parse(q.end))) {
      const end = new Date(q.end);
      // If date-only string (YYYY-MM-DD), extend to end of day
      if (/^\d{4}-\d{2}-\d{2}$/.test(q.end)) end.setHours(23, 59, 59, 999);
      createdAt.lte = end;
    }
    if (Object.keys(createdAt).length) {
      where.createdAt = createdAt;
    }

    const take = Math.min(200, Math.max(1, parseInt(q?.take ?? '50', 10)));

    const logs = await this.prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { username: true, role: true } } },
      take,
    });

    return logs;
  }
}
