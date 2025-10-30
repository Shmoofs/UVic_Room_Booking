import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

export function middleware(_request: NextRequest) {
  return NextResponse.next(); // allow all routes
}

export const config = {
  matcher: [], // disable matching (no auth gating via middleware)
};