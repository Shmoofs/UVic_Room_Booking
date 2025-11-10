#!/usr/bin/env ts-node

/**
 * MCP Server Launcher (TypeScript)
 * 
 * This script launches the MCP server in standalone mode using stdio transport.
 * AI agents can connect to this server directly via subprocess communication.
 * 
 * Usage:
 *   npm run mcp:server
 *   or
 *   ts-node scripts/mcp-server.ts
 * 
 * The server will use the same NestJS dependency injection and database
 * connections as the main application.
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { McpServerService } from '../src/mcp/mcp-server.service';

async function bootstrap() {
  // Create NestJS application context (without HTTP server)
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: process.env.NODE_ENV === 'development' ? ['error', 'warn', 'log'] : ['error'],
  });

  // Get the MCP server service
  const mcpServerService = app.get(McpServerService);

  // Force start the MCP server (bypass environment check)
  process.env.ENABLE_MCP_SERVER = 'true';
  await mcpServerService.onApplicationBootstrap();

  // Keep the process alive
  process.on('SIGINT', async () => {
    console.log('Shutting down MCP server...');
    await mcpServerService.onApplicationShutdown();
    await app.close();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('Shutting down MCP server...');
    await mcpServerService.onApplicationShutdown();
    await app.close();
    process.exit(0);
  });

  console.log('MCP server is running. Connect via stdio transport.');
}

bootstrap().catch((error) => {
  console.error('Failed to start MCP server:', error);
  process.exit(1);
});