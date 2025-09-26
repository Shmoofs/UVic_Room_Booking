import db from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get('date');

  const appointments = db
    .prepare('SELECT slot_id FROM appointments WHERE appointment_date = ?')
    .all(date);

  const bookedIds = appointments.map((a: any) => a.slot_id);

  const slots = db.prepare('SELECT * FROM time_slots').all();

  const merged = slots.map((slot: any) => ({
    ...slot,
    is_available: bookedIds.includes(slot.id) ? 0 : 1,
  }));

  return NextResponse.json({ slots: merged });
}
