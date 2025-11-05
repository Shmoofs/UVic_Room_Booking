import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiKeyGuard } from '../auth/api-key.guard';
import { McpService } from './mcp.service';
import type { McpExecuteRequest } from './mcp.service';

@Controller('mcp')
@UseGuards(ApiKeyGuard)
export class McpController {
  constructor(private readonly mcp: McpService) {}

  @Get('tools')
  tools() {
    return this.mcp.listTools();
  }

  @Post('execute')
  execute(@Body() body: McpExecuteRequest) {
    return this.mcp.execute(body);
  }
}


