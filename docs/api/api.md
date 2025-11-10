# Introduction

This folder should contain the documentation explaining how to use your APIs. This can be the entrypoint for Swagger, or any other method you want to use to document your api.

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