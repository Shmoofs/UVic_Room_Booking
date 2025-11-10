# UVic Room Booking API Documentation

This document explains how to use the various APIs provided by the UVic Room Booking System, including traditional HTTP endpoints and the Model Context Protocol (MCP) server for AI agents.

## External API

Endpoint: `POST /external/bookings`

Auth: Header `x-api-key: <your-key>`

Request body:

```json
{
  "room_id": 101,
  "booking_date": "2025-11-10",
  "start_time": "10:00",
  "end_time": "11:00",
  "attendees": 4,
  "user_id": "external-client"
}
```

Responses:
- 200: `{ "data": [ { ...booking } ] }`
- 409: room conflict
- 400: validation error

## MCP over HTTP

All MCP endpoints require `x-api-key`.

- `GET /mcp/tools` → returns available tools and JSON Schemas.
- `POST /mcp/execute` → body:

```json
{ "name": "check_availability", "arguments": { "room_id": 101, "booking_date": "2025-11-10", "start_time": "10:00", "end_time": "11:00" } }
```

Response:

```json
{ "ok": true, "result": { "available": true } }
```

## MCP Server (Model Context Protocol)

The system provides a dedicated MCP server that AI agents can connect to directly using the stdio transport protocol. This is the recommended way for AI agents to interact with the room booking system.

### MCP Server Setup

1. **Start the MCP server:**
   ```bash
   cd src/backend
   npm run mcp:server
   ```

2. **Configure your AI client** to connect to the MCP server using stdio transport:
   ```json
   {
     "mcpServers": {
       "uvic-room-booking": {
         "command": "npm",
         "args": ["run", "mcp:server"],
         "cwd": "/path/to/your/uvic-room-booking/src/backend"
       }
     }
   }
   ```

### Available MCP Tools

The MCP server provides the following tools for AI agents:

#### 1. `check_availability`
Check if a room is available for a specific time slot.

**Parameters:**
- `room_id` (integer, required): The ID of the room to check
- `booking_date` (string, required): Date in YYYY-MM-DD format
- `start_time` (string, required): Start time in HH:MM format
- `end_time` (string, required): End time in HH:MM format

**Returns:**
```json
{
  "available": true,
  "room_id": 101,
  "booking_date": "2025-11-10",
  "start_time": "10:00",
  "end_time": "11:00",
  "success": true
}
```

#### 2. `book_room`
Book a room for a specific time slot.

**Parameters:**
- `room_id` (integer, required): The ID of the room to book
- `booking_date` (string, required): Date in YYYY-MM-DD format
- `start_time` (string, required): Start time in HH:MM format
- `end_time` (string, required): End time in HH:MM format
- `attendees` (integer, optional): Number of attendees (minimum 1, defaults to 1)
- `user_id` (string, optional): ID of the user making the booking (defaults to "mcp-agent")

**Returns:**
```json
{
  "success": true,
  "booking": {
    "booking_id": 123,
    "room_name": "ECS 104 – Classroom",
    "room_building": "Engineering and Computer Science Building",
    "booking_date": "2025-11-10",
    "start_time": "10:00",
    "end_time": "11:00",
    "attendees": 5,
    "status": "CONFIRMED"
  }
}
```

#### 3. `list_rooms`
List all available rooms with their details.

**Parameters:**
- `building` (string, optional): Filter by building name
- `min_capacity` (integer, optional): Minimum capacity required

**Returns:**
```json
{
  "success": true,
  "rooms": [
    {
      "room_id": 101,
      "name": "ECS 104 – Classroom",
      "building": "Engineering and Computer Science Building",
      "capacity": 60,
      "av_equipment": "2 digital video projectors; A built-in classroom computer...",
      "location": "of the Engineering and Computer Science Building"
    }
  ],
  "total": 1
}
```

#### 4. `get_room_details`
Get detailed information about a specific room.

**Parameters:**
- `room_id` (integer, required): The ID of the room

**Returns:**
```json
{
  "success": true,
  "room": {
    "room_id": 101,
    "name": "ECS 104 – Classroom",
    "building": "Engineering and Computer Science Building",
    "capacity": 60,
    "av_equipment": "2 digital video projectors; A built-in classroom computer...",
    "location": "of the Engineering and Computer Science Building",
    "url": "https://www.uvic.ca/search/rooms/pages/ecs-104-classroom.php",
    "upcoming_bookings": [
      {
        "booking_id": 123,
        "date": "2025-11-10",
        "start_time": "10:00",
        "end_time": "11:00",
        "attendees": 5,
        "status": "CONFIRMED"
      }
    ]
  }
}
```

#### 5. `list_bookings`
List bookings for a specific date range or room.

**Parameters:**
- `room_id` (integer, optional): Filter by room ID
- `start_date` (string, optional): Start date in YYYY-MM-DD format
- `end_date` (string, optional): End date in YYYY-MM-DD format
- `user_id` (string, optional): Filter by user ID

**Returns:**
```json
{
  "success": true,
  "bookings": [
    {
      "booking_id": 123,
      "room_name": "ECS 104 – Classroom",
      "room_building": "Engineering and Computer Science Building",
      "booking_date": "2025-11-10",
      "start_time": "10:00",
      "end_time": "11:00",
      "attendees": 5,
      "status": "CONFIRMED",
      "user_id": "mcp-agent"
    }
  ],
  "total": 1
}
```

#### 6. `cancel_booking`
Cancel an existing booking.

**Parameters:**
- `booking_id` (integer, required): The ID of the booking to cancel
- `cancellation_reason` (string, optional): Reason for cancellation

**Returns:**
```json
{
  "success": true,
  "cancelled_booking": {
    "booking_id": 123,
    "room_name": "ECS 104 – Classroom",
    "booking_date": "2025-11-10",
    "start_time": "10:00",
    "end_time": "11:00",
    "status": "CANCELLED",
    "cancellation_reason": "Cancelled via MCP"
  }
}
```

### MCP Server Development

For development and testing:

1. **Test basic connectivity:**
   ```bash
   npm run mcp:test-client
   ```

2. **Configuration files:**
   - `.env.mcp` - Environment variables for MCP server
   - `mcp-config.json` - Sample configuration for AI clients

3. **Integration with NestJS:**
   - The MCP server runs in the same application context as the HTTP server
   - Shares the same database connections and business logic
   - Uses proper dependency injection and lifecycle management

### Error Handling

All MCP tools return structured error responses when something goes wrong:

```json
{
  "error": "Room with ID 999 not found",
  "success": false
}
```

Common error scenarios:
- Invalid room ID
- Room not available (booking conflicts)
- Invalid date/time formats
- Capacity exceeded
- Database connection issues