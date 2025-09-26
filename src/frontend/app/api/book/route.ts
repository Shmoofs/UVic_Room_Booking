import db from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { slot_id, customer_name, customer_email, appointment_date } = body;

  try {
    // Check if already booked
    const existing = db
      .prepare(
        'SELECT * FROM appointments WHERE slot_id = ? AND appointment_date = ?'
      )
      .get(slot_id, appointment_date);

    if (existing) {
      return NextResponse.json(
        { message: 'Slot already booked.' },
        { status: 400 }
      );
    }

    const stmt = db.prepare(`
      INSERT INTO appointments (slot_id, customer_name, customer_email, appointment_date)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(slot_id, customer_name, customer_email, appointment_date);

    return NextResponse.json({ message: 'Booked successfully' });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
