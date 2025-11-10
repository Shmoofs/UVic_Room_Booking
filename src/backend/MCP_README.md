# MCP Server Implementation for UVic Room Booking

This document describes the Model Context Protocol (MCP) server implementation that allows AI agents to interact with the UVic Room Booking System.

## Overview

The MCP server provides a standardized way for AI agents to:
- Check room availability
- Book rooms
- List available rooms
- Get room details
- View existing bookings
- Cancel bookings

## Architecture

The MCP server is built using:
- **@modelcontextprotocol/sdk**: Official MCP TypeScript SDK
- **NestJS Integration**: Shares the same application context and dependency injection
- **stdio Transport**: Standard input/output communication protocol
- **Prisma Database**: Same database connection as the main application

## Files Created

```
src/backend/
├── src/mcp/
│   ├── mcp-server.service.ts    # Main MCP server implementation
│   ├── mcp.service.ts          # Existing HTTP MCP service
│   ├── mcp.controller.ts       # HTTP MCP endpoints
│   └── mcp.module.ts           # NestJS module configuration
├── scripts/
│   ├── mcp-server.ts           # MCP server launcher script
│   ├── mcp-server.js           # Compiled version
│   └── mcp-test-client.ts      # Test client
├── .env.mcp                    # MCP environment variables
├── mcp-config.json             # Sample AI client configuration
└── package.json                # Updated with MCP scripts
```

## Usage

### Starting the MCP Server

```bash
cd src/backend
DATABASE_URL="file:./dev.db" npm run mcp:server
```

The server will output: "MCP server is running. Connect via stdio transport."

### Configuring AI Clients

Add this configuration to your AI client (e.g., Claude Desktop, Cline):

```json
{
  "mcpServers": {
    "uvic-room-booking": {
      "command": "npm",
      "args": ["run", "mcp:server"],
      "cwd": "/absolute/path/to/your/uvic-room-booking/src/backend",
      "env": {
        "DATABASE_URL": "file:./dev.db"
      }
    }
  }
}
```

### Available Tools

1. **check_availability**: Check if a room is available
2. **book_room**: Book a room for a time slot
3. **list_rooms**: List all rooms with optional filters
4. **get_room_details**: Get detailed room information
5. **list_bookings**: List bookings with filters
6. **cancel_booking**: Cancel an existing booking

## Testing

### Basic Connectivity Test
```bash
npm run mcp:test-client
```

### Manual Testing
1. Start the MCP server in one terminal
2. Use an MCP-compatible AI client to connect
3. Ask the AI to list rooms or make bookings

## Integration with Existing System

The MCP server:
- ✅ Uses the same NestJS dependency injection system
- ✅ Shares the same Prisma database connection
- ✅ Follows the same business logic and validation rules
- ✅ Integrates with the application lifecycle
- ✅ Provides comprehensive error handling

## Comparison: HTTP vs MCP

| Feature | HTTP Endpoints | MCP Server |
|---------|---------------|------------|
| **Transport** | HTTP REST | stdio (standard I/O) |
| **Authentication** | API Key header | None (process-level security) |
| **Client Type** | Any HTTP client | MCP-compatible AI agents |
| **Use Case** | External integrations | AI agent interactions |
| **Tools Available** | 2 (check_availability, book_room) | 6 (full room management) |
| **Error Format** | HTTP status codes | Structured JSON responses |

## Development Notes

### Medieval English Instruction
As per thy project's custom instructions, when working on the `read-me-first.md` file, all changes should be translated to medieval English. However, for technical documentation and API specifications, modern English is used for clarity and usability.

### Future Enhancements

Potential improvements for the MCP server:
- **SSE Transport**: Add Server-Sent Events transport for web-based AI clients
- **Authentication**: Add optional authentication for MCP connections
- **Rate Limiting**: Implement rate limiting for MCP tool calls
- **Logging**: Enhanced logging for MCP operations
- **Metrics**: Add metrics collection for MCP usage

### Troubleshooting

**Problem**: "Environment variable not found: DATABASE_URL"
**Solution**: Set the DATABASE_URL environment variable when starting the server

**Problem**: "MCP server failed to start"
**Solution**: Ensure @modelcontextprotocol/sdk is properly installed and check the server logs

**Problem**: "AI client can't connect"
**Solution**: Verify the command and working directory in your AI client configuration

## Example AI Agent Interactions

Once connected, an AI agent can perform tasks like:

```
User: "Book room ECS 104 for tomorrow from 2-3 PM for 10 people"
AI: I'll help you book that room. Let me first check availability and find the room.

[AI uses list_rooms to find ECS 104]
[AI uses check_availability to verify the time slot]
[AI uses book_room to make the reservation]

AI: ✅ Successfully booked ECS 104 (Engineering and Computer Science Building) 
    for tomorrow 14:00-15:00 for 10 attendees. Booking ID: 123.
```

The MCP server enables natural, conversational room booking through AI agents while maintaining all the business rules and data consistency of the original system.