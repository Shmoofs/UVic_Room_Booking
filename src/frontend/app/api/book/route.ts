import { PrismaClient, Booking } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

const prisma = new PrismaClient();

/**
 * GET /api/bookings
 * Optional query params:
 * - user_email
 * - room_id
 * - from (YYYY-MM-DD)
 * - to (YYYY-MM-DD)
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const user_email = searchParams.get("user_email");
    const room_id = searchParams.get("room_id");
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const where: any = {};

    // Filter by user email
    if (user_email) {
      const user = await prisma.user.findUnique({ where: { email: user_email } });
      if (!user) {
        return NextResponse.json({ message: "User not found" }, { status: 404 });
      }
      where.user_id = user.user_id;
    }

    // Filter by room
    if (room_id) {
      where.room_id = Number(room_id);
    }

    // Filter by date range
    if (from || to) {
      where.booking_date = {};
      if (from) where.booking_date.gte = from;
      if (to) where.booking_date.lte = to;
    }

    // Fetch bookings with related user and room
    const bookings: Booking[] = await prisma.booking.findMany({
      where,
      include: { user: true, room: true },
      orderBy: { booking_date: "desc" },
    });

    return NextResponse.json(bookings);
  } catch (error) {
    console.error("GET /api/bookings error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

/**
 * POST /api/bookings
 * Body:
 * {
 *   room_id: number,
 *   user_email: string,
 *   user_name: string,
 *   booking_date: string (YYYY-MM-DD),
 *   start_time: string (HH:mm),
 *   end_time: string (HH:mm),
 *   attendees: number
 * }
 */
export async function POST(req: NextRequest) {
  try {
    const body: {
      room_id: number;
      user_email: string;
      user_name: string;
      booking_date: string;
      start_time: string;
      end_time: string;
      attendees: number;
    } = await req.json();

    const { room_id, user_email, user_name, booking_date, start_time, end_time, attendees } = body;

    // Upsert the user
    const user = await prisma.user.upsert({
      where: { email: user_email },
      update: { name: user_name },
      create: { email: user_email, name: user_name, role: "STAFF" },
    });

    // Check for overlapping bookings
    const overlapping: Booking | null = await prisma.booking.findFirst({
      where: {
        room_id,
        booking_date,
        AND: [
          { start_time: { lt: end_time } },
          { end_time: { gt: start_time } },
        ],
        status: { not: "CANCELLED" },
      },
    });

    if (overlapping) {
      return NextResponse.json(
        { message: "Room already booked for that time slot." },
        { status: 400 }
      );
    }

    // Create the booking
    const booking = await prisma.booking.create({
      data: {
        user_id: user.user_id,
        room_id,
        booking_date,
        start_time,
        end_time,
        attendees,
        status: "PENDING",
      },
      include: { user: true, room: true },
    });

    return NextResponse.json({ message: "Booked successfully", booking });
  } catch (error) {
    console.error("POST /api/bookings error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

