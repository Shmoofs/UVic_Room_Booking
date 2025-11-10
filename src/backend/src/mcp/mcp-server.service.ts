import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { PrismaService } from '../prisma/prisma.service';

const isDate = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
const isTime = (t?: string) => !!t && /^\d{2}:\d{2}$/.test(t);

@Injectable()
export class McpServerService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(McpServerService.name);
  private server: Server | null = null;
  private transport: StdioServerTransport | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async onApplicationBootstrap() {
    // Only start MCP server if explicitly enabled via environment variable
    if (process.env.ENABLE_MCP_SERVER === 'true') {
      await this.startMcpServer();
    }
  }

  async onApplicationShutdown() {
    if (this.server) {
      await this.server.close();
      this.logger.log('MCP server stopped');
    }
  }

  private async startMcpServer() {
    try {
      // Create the server
      this.server = new Server(
        {
          name: 'uvic-room-booking',
          version: '1.0.0',
        },
        {
          capabilities: {
            tools: {},
          },
        }
      );

      // Set up tool handlers
      this.setupToolHandlers();

      // Create stdio transport
      this.transport = new StdioServerTransport();
      
      // Connect the server to the transport
      await this.server.connect(this.transport);
      
      this.logger.log('MCP server started with stdio transport');
    } catch (error) {
      this.logger.error('Failed to start MCP server:', error);
      throw error;
    }
  }

  private setupToolHandlers() {
    if (!this.server) return;

    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'check_availability',
            description: 'Check if a room is available for a specific time slot',
            inputSchema: {
              type: 'object',
              required: ['room_id', 'booking_date', 'start_time', 'end_time'],
              properties: {
                room_id: { 
                  type: 'integer', 
                  description: 'The ID of the room to check' 
                },
                booking_date: { 
                  type: 'string', 
                  pattern: '^\\d{4}-\\d{2}-\\d{2}$',
                  description: 'Date in YYYY-MM-DD format' 
                },
                start_time: { 
                  type: 'string', 
                  pattern: '^\\d{2}:\\d{2}$',
                  description: 'Start time in HH:MM format' 
                },
                end_time: { 
                  type: 'string', 
                  pattern: '^\\d{2}:\\d{2}$',
                  description: 'End time in HH:MM format' 
                },
              },
            },
          },
          {
            name: 'book_room',
            description: 'Book a room for a specific time slot',
            inputSchema: {
              type: 'object',
              required: ['room_id', 'booking_date', 'start_time', 'end_time'],
              properties: {
                room_id: { 
                  type: 'integer', 
                  description: 'The ID of the room to book' 
                },
                booking_date: { 
                  type: 'string', 
                  pattern: '^\\d{4}-\\d{2}-\\d{2}$',
                  description: 'Date in YYYY-MM-DD format' 
                },
                start_time: { 
                  type: 'string', 
                  pattern: '^\\d{2}:\\d{2}$',
                  description: 'Start time in HH:MM format' 
                },
                end_time: { 
                  type: 'string', 
                  pattern: '^\\d{2}:\\d{2}$',
                  description: 'End time in HH:MM format' 
                },
                attendees: { 
                  type: 'integer', 
                  minimum: 1,
                  description: 'Number of attendees (minimum 1)' 
                },
                user_id: { 
                  type: 'string',
                  description: 'ID of the user making the booking (optional, defaults to "agent")' 
                },
              },
            },
          },
          {
            name: 'list_rooms',
            description: 'List all available rooms with their details',
            inputSchema: {
              type: 'object',
              properties: {
                building: { 
                  type: 'string',
                  description: 'Filter by building name (optional)' 
                },
                min_capacity: { 
                  type: 'integer',
                  minimum: 1,
                  description: 'Minimum capacity required (optional)' 
                },
              },
            },
          },
          {
            name: 'get_room_details',
            description: 'Get detailed information about a specific room',
            inputSchema: {
              type: 'object',
              required: ['room_id'],
              properties: {
                room_id: { 
                  type: 'integer', 
                  description: 'The ID of the room' 
                },
              },
            },
          },
          {
            name: 'list_bookings',
            description: 'List bookings for a specific date range or room',
            inputSchema: {
              type: 'object',
              properties: {
                room_id: { 
                  type: 'integer',
                  description: 'Filter by room ID (optional)' 
                },
                start_date: { 
                  type: 'string', 
                  pattern: '^\\d{4}-\\d{2}-\\d{2}$',
                  description: 'Start date in YYYY-MM-DD format (optional)' 
                },
                end_date: { 
                  type: 'string', 
                  pattern: '^\\d{4}-\\d{2}-\\d{2}$',
                  description: 'End date in YYYY-MM-DD format (optional)' 
                },
                user_id: { 
                  type: 'string',
                  description: 'Filter by user ID (optional)' 
                },
              },
            },
          },
          {
            name: 'cancel_booking',
            description: 'Cancel an existing booking',
            inputSchema: {
              type: 'object',
              required: ['booking_id'],
              properties: {
                booking_id: { 
                  type: 'integer', 
                  description: 'The ID of the booking to cancel' 
                },
                cancellation_reason: { 
                  type: 'string',
                  description: 'Reason for cancellation (optional)' 
                },
              },
            },
          },
        ] as Tool[],
      };
    });

    // Handle tool execution
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'check_availability':
            return { content: [{ type: 'text', text: JSON.stringify(await this.checkAvailability(args || {})) }] };
          
          case 'book_room':
            return { content: [{ type: 'text', text: JSON.stringify(await this.bookRoom(args || {})) }] };
          
          case 'list_rooms':
            return { content: [{ type: 'text', text: JSON.stringify(await this.listRooms(args || {})) }] };
          
          case 'get_room_details':
            return { content: [{ type: 'text', text: JSON.stringify(await this.getRoomDetails(args || {})) }] };
          
          case 'list_bookings':
            return { content: [{ type: 'text', text: JSON.stringify(await this.listBookings(args || {})) }] };
          
          case 'cancel_booking':
            return { content: [{ type: 'text', text: JSON.stringify(await this.cancelBooking(args || {})) }] };
          
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`Tool execution error for ${name}:`, error);
        return { 
          content: [{ 
            type: 'text', 
            text: JSON.stringify({ error: errorMessage, success: false }) 
          }] 
        };
      }
    });
  }

  // Tool implementation methods
  private async checkAvailability(args: Record<string, any>) {
    const { room_id, booking_date, start_time, end_time } = args;
    
    if (!room_id || !isDate(booking_date) || !isTime(start_time) || !isTime(end_time)) {
      throw new Error('Invalid arguments: room_id, booking_date (YYYY-MM-DD), start_time (HH:MM), and end_time (HH:MM) are required');
    }
    
    if (start_time >= end_time) {
      throw new Error('Invalid time range: start_time must be before end_time');
    }

    const conflict = await this.prisma.booking.findFirst({
      where: {
        room_id: Number(room_id),
        booking_date,
        AND: [
          { start_time: { lt: end_time } },
          { end_time: { gt: start_time } }
        ],
      },
    });

    return { 
      available: !conflict,
      room_id: Number(room_id),
      booking_date,
      start_time,
      end_time,
      success: true
    };
  }

  private async bookRoom(args: Record<string, any>) {
    const { user_id, room_id, booking_date, start_time, end_time, attendees } = args;
    const finalAttendees = Math.max(1, Number(attendees || 1));
    
    if (!room_id || !isDate(booking_date) || !isTime(start_time) || !isTime(end_time)) {
      throw new Error('Invalid arguments: room_id, booking_date (YYYY-MM-DD), start_time (HH:MM), and end_time (HH:MM) are required');
    }
    
    if (start_time >= end_time) {
      throw new Error('Invalid time range: start_time must be before end_time');
    }

    // Check for conflicts
    const conflict = await this.prisma.booking.findFirst({
      where: {
        room_id: Number(room_id),
        booking_date,
        AND: [
          { start_time: { lt: end_time } },
          { end_time: { gt: start_time } }
        ],
      },
    });

    if (conflict) {
      throw new Error('Room already reserved for this time slot. Please try another room or time.');
    }

    // Check if room exists and get details
    const room = await this.prisma.room.findUnique({
      where: { room_id: Number(room_id) }
    });

    if (!room) {
      throw new Error(`Room with ID ${room_id} not found`);
    }

    if (finalAttendees > room.capacity) {
      throw new Error(`Number of attendees (${finalAttendees}) exceeds room capacity (${room.capacity})`);
    }

    const booking = await this.prisma.booking.create({
      data: {
        user_id: user_id ?? 'mcp-agent',
        room_id: Number(room_id),
        booking_date,
        start_time,
        end_time,
        attendees: finalAttendees,
        status: 'CONFIRMED',
      },
      include: {
        room: true,
      },
    });

    return {
      success: true,
      booking: {
        booking_id: booking.booking_id,
        room_name: booking.room.name,
        room_building: booking.room.building,
        booking_date: booking.booking_date,
        start_time: booking.start_time,
        end_time: booking.end_time,
        attendees: booking.attendees,
        status: booking.status,
      },
    };
  }

  private async listRooms(args: Record<string, any>) {
    const { building, min_capacity } = args;
    
    const where: any = {};
    if (building) {
      where.building = { contains: building, mode: 'insensitive' };
    }
    if (min_capacity) {
      where.capacity = { gte: Number(min_capacity) };
    }

    const rooms = await this.prisma.room.findMany({
      where,
      orderBy: [{ building: 'asc' }, { name: 'asc' }],
    });

    return {
      success: true,
      rooms: rooms.map(room => ({
        room_id: room.room_id,
        name: room.name,
        building: room.building,
        capacity: room.capacity,
        av_equipment: room.av_equipment,
        location: room.location,
      })),
      total: rooms.length,
    };
  }

  private async getRoomDetails(args: Record<string, any>) {
    const { room_id } = args;
    
    if (!room_id) {
      throw new Error('room_id is required');
    }

    const room = await this.prisma.room.findUnique({
      where: { room_id: Number(room_id) },
      include: {
        bookings: {
          where: {
            booking_date: {
              gte: new Date().toISOString().split('T')[0], // Today or later
            },
          },
          orderBy: [{ booking_date: 'asc' }, { start_time: 'asc' }],
          take: 10, // Limit to next 10 bookings
        },
      },
    });

    if (!room) {
      throw new Error(`Room with ID ${room_id} not found`);
    }

    return {
      success: true,
      room: {
        room_id: room.room_id,
        name: room.name,
        building: room.building,
        capacity: room.capacity,
        av_equipment: room.av_equipment,
        location: room.location,
        url: room.url,
        upcoming_bookings: room.bookings.map(booking => ({
          booking_id: booking.booking_id,
          date: booking.booking_date,
          start_time: booking.start_time,
          end_time: booking.end_time,
          attendees: booking.attendees,
          status: booking.status,
        })),
      },
    };
  }

  private async listBookings(args: Record<string, any>) {
    const { room_id, start_date, end_date, user_id } = args;
    
    const where: any = {};
    
    if (room_id) {
      where.room_id = Number(room_id);
    }
    
    if (user_id) {
      where.user_id = user_id;
    }
    
    if (start_date && end_date) {
      where.booking_date = {
        gte: start_date,
        lte: end_date,
      };
    } else if (start_date) {
      where.booking_date = { gte: start_date };
    } else if (end_date) {
      where.booking_date = { lte: end_date };
    }

    const bookings = await this.prisma.booking.findMany({
      where,
      include: {
        room: true,
      },
      orderBy: [{ booking_date: 'asc' }, { start_time: 'asc' }],
      take: 100, // Limit results
    });

    return {
      success: true,
      bookings: bookings.map(booking => ({
        booking_id: booking.booking_id,
        room_name: booking.room.name,
        room_building: booking.room.building,
        booking_date: booking.booking_date,
        start_time: booking.start_time,
        end_time: booking.end_time,
        attendees: booking.attendees,
        status: booking.status,
        user_id: booking.user_id,
      })),
      total: bookings.length,
    };
  }

  private async cancelBooking(args: Record<string, any>) {
    const { booking_id, cancellation_reason } = args;
    
    if (!booking_id) {
      throw new Error('booking_id is required');
    }

    const booking = await this.prisma.booking.findUnique({
      where: { booking_id: Number(booking_id) },
      include: { room: true },
    });

    if (!booking) {
      throw new Error(`Booking with ID ${booking_id} not found`);
    }

    const updatedBooking = await this.prisma.booking.update({
      where: { booking_id: Number(booking_id) },
      data: {
        status: 'CANCELLED',
        cancellation_reason: cancellation_reason || 'Cancelled via MCP',
      },
      include: { room: true },
    });

    return {
      success: true,
      cancelled_booking: {
        booking_id: updatedBooking.booking_id,
        room_name: updatedBooking.room.name,
        booking_date: updatedBooking.booking_date,
        start_time: updatedBooking.start_time,
        end_time: updatedBooking.end_time,
        status: updatedBooking.status,
        cancellation_reason: updatedBooking.cancellation_reason,
      },
    };
  }
}