import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly allowedKeys: Set<string>;

  constructor() {
    const raw = process.env.API_KEYS || '';
    this.allowedKeys = new Set(
      raw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
    );
  }

  canActivate(context: ExecutionContext): boolean {
    // If no keys configured, deny by default to avoid accidental exposure
    if (this.allowedKeys.size === 0) {
      throw new UnauthorizedException('API key not configured');
    }

    const req: Request = context.switchToHttp().getRequest();
    const provided = (req.headers['x-api-key'] as string | undefined) ?? '';
    if (!provided || !this.allowedKeys.has(provided)) {
      throw new UnauthorizedException('Invalid API key');
    }
    return true;
  }
}
