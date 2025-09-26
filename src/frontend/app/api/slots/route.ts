// app/api/slots/route.ts
import db from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  const stmt = db.prepare('SELECT * FROM time_slots');
  const slots = stmt.all();

  return NextResponse.json({ slots });
}
