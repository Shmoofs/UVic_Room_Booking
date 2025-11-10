#!/usr/bin/env ts-node

/**
 * Simple MCP Test Client
 * 
 * This script demonstrates basic connectivity to the MCP server.
 * For full testing, use a proper MCP client like Claude Desktop or another AI tool.
 * 
 * Usage:
 *   npm run mcp:test-client
 */

console.log(`
🏢 UVic Room Booking MCP Server Test

This is a simplified test client. For full MCP functionality testing,
use a proper MCP client like Claude Desktop, Cline, or other AI tools
that support the Model Context Protocol.

To test the MCP server:

1. Start the MCP server:
   npm run mcp:server

2. Configure an AI client to connect to it via stdio transport

3. The server provides these tools:
   - check_availability: Check if a room is available
   - book_room: Book a room for a time slot  
   - list_rooms: List all available rooms
   - get_room_details: Get details about a specific room
   - list_bookings: List bookings for a date range
   - cancel_booking: Cancel an existing booking

Example MCP client configuration:
{
  "mcpServers": {
    "uvic-room-booking": {
      "command": "npm",
      "args": ["run", "mcp:server"],
      "cwd": "/path/to/your/backend"
    }
  }
}

For testing with HTTP endpoints (existing functionality):
- GET http://localhost:3001/mcp/tools (requires x-api-key header)
- POST http://localhost:3001/mcp/execute (requires x-api-key header)

The MCP server integrates with thy existing NestJS application
and shares the same database and business logic.
`);

// Simple connectivity test
async function basicConnectivityTest() {
  try {
    console.log('🔍 Testing basic server startup...');
    
    // Import the server service to test instantiation
    const { NestFactory } = require('@nestjs/core');
    const { AppModule } = require('../src/app.module');
    
    // Create application context
    const app = await NestFactory.createApplicationContext(AppModule, {
      logger: false,
    });
    
    console.log('✅ NestJS application context created successfully');
    
    // Get MCP server service to verify it can be instantiated
    const { McpServerService } = require('../src/mcp/mcp-server.service');
    const mcpService = app.get(McpServerService);
    
    console.log('✅ MCP server service instantiated successfully');
    
    await app.close();
    console.log('✅ Basic connectivity test passed!\n');
    
    console.log('To connect an AI client to thy MCP server:');
    console.log('1. Run: npm run mcp:server');
    console.log('2. Configure thy AI client to use stdio transport');
    console.log('3. Point it to the command: npm run mcp:server\n');
    
  } catch (error) {
    console.error('❌ Basic connectivity test failed:', error);
    process.exit(1);
  }
}

basicConnectivityTest();