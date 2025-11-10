import { Module } from '@nestjs/common';
import { McpController } from './mcp.controller';
import { McpService } from './mcp.service';
import { McpServerService } from './mcp-server.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [McpController],
  providers: [McpService, McpServerService],
  exports: [McpServerService],
})
export class McpModule {}


