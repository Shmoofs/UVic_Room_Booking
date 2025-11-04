'use client';

import { useEffect, useState, Fragment } from 'react';
import { apiFetch } from '@/app/lib/api';

// --- TYPE DEFINITIONS (Unchanged) ---
type BookingGroup = {
  group_id: string;
  room_id: number;
  room: { name: string; building: string; capacity: number };
  dates?: string[];
  days?: string[];
  start_time: string;
  end_time: string;
  booking_ids?: Array<number | string>;
  status?: string;
};

type LegacyBooking = {
  booking_id: number | string;
  room_id: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  room: { name: string; building: string; capacity: number };
};

// --- HELPER FUNCTIONS (Unchanged) ---
const pad2 = (n: number) => String(n).padStart(2, '0');
const toHHMM = (t: string) => {
  const [h = '00', m = '00'] = (t || '').split(':');
  return `${pad2(Number(h))}:${pad2(Number(m))}`;
};
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dayNameFromDateStr = (dateStr: string) => {
  const d = new Date(`${dateStr}T00:00:00`);
  return DAY_NAMES[d.getDay()];
};

// --- NEW BOOKING CALENDAR COMPONENT (Updated) ---

// Calendar display settings
const CALENDAR_HOURS = Array.from({ length: 24 }, (_, i) => i); // 0 (12am) to 23 (11pm)
const COLOR_CLASSES = [
  'bg-blue-100 border-blue-300 text-blue-800',
  'bg-green-100 border-green-300 text-green-800',
  'bg-yellow-100 border-yellow-300 text-yellow-800',
  'bg-purple-100 border-purple-300 text-purple-800',
  'bg-pink-100 border-pink-300 text-pink-800',
  'bg-indigo-100 border-indigo-300 text-indigo-800',
  'bg-teal-100 border-teal-300 text-teal-800',
];

// Simple hash function to pick a consistent color
const simpleHash = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
};

// Formats 24-hour time to AM/PM
const formatHour = (hour: number) => {
  if (hour === 0) return '12:00 AM';
  if (hour === 12) return '12:00 PM';
  if (hour < 12) return `${hour}:00 AM`;
  return `${hour - 12}:00 PM`;
};

function BookingCalendar({ groups }: { groups: BookingGroup[] }) {
  return (
    // Wrapper with max-height and overflow-auto enables scrolling
    <div className="border border-gray-300 shadow-sm rounded-lg overflow-auto max-h-[75vh] relative">
      {/* The grid layout. 
        1st col is for time (min 6rem, auto-sized).
        Next 7 cols are for days (min 10rem, expand to fill).
      */}
      <div className="grid grid-cols-[minmax(6rem,auto)_repeat(7,minmax(10rem,1fr))]">
        
        {/* Header: Time (Top-left sticky corner) */}
        <div className="p-2 text-xs font-semibold text-gray-600 border-b border-r border-gray-300 bg-gray-100/95 backdrop-blur-sm text-right sticky top-0 left-0 z-20">
          Time
        </div>

        {/* Header: Days (Sticky top row) */}
        {DAY_NAMES.map((day) => (
          <div
            key={day}
            className="p-2 text-sm font-semibold text-gray-700 text-center border-b border-r border-gray-300 bg-gray-100/95 backdrop-blur-sm sticky top-0 z-10 last:border-r-0"
          >
            {day}
          </div>
        ))}

        {/* Hour Rows */}
        {CALENDAR_HOURS.map((hour) => (
          <Fragment key={hour}>
            {/* Time Cell (Sticky left column) */}
            <div className="p-2 text-xs text-gray-500 text-right border-b border-r border-gray-300 h-20 sticky left-0 z-10 bg-gray-50/95 backdrop-blur-sm">
              {formatHour(hour)}
            </div>

            {/* Day Cells for this hour (Main scrollable grid) */}
            {DAY_NAMES.map((day) => (
              <div
                key={day}
                className="relative border-b border-r border-gray-300 last:border-r-0 min-h-[5rem]"
              >
                {/* Find and render bookings that START this hour on this day */}
                {groups
                  .filter(
                    (g) =>
                      g.days?.includes(day) &&
                      parseInt(g.start_time.split(':')[0]) === hour
                  )
                  .map((g, index) => {
                    // Calculate positioning and height
                    const startMin = parseInt(g.start_time.split(':')[1] || '0');
                    const endHour = parseInt(g.end_time.split(':')[0]);
                    const endMin = parseInt(g.end_time.split(':')[1] || '0');

                    const startTotalMin = hour * 60 + startMin;
                    const endTotalMin = endHour * 60 + endMin;
                    const durationInMin = endTotalMin - startTotalMin;

                    if (durationInMin <= 0) return null; // Skip invalid bookings

                    // Calculate percentage-based top and height
                    const topPercent = (startMin / 60) * 100;
                    const heightPercent = (durationInMin / 60) * 100;

                    const colorClass =
                      COLOR_CLASSES[simpleHash(g.group_id) % COLOR_CLASSES.length];

                    return (
                      <div
                        key={g.group_id}
                        className={`absolute z-10 p-1 rounded border text-[10px] leading-tight overflow-hidden ${colorClass}`}
                        style={{
                          top: `${topPercent}%`,
                          height: `${heightPercent}%`,
                          // Simple overlap handling: indent subsequent bookings
                          left: `${index * 10}%`,
                          right: '0.125rem',
                          width: `${100 - index * 10}%`,
                        }}
                      >
                        <div className="font-semibold">{g.room.name}</div>
                        <div className="opacity-80">{g.room.building}</div>
                      </div>
                    );
                  })}
              </div>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}


// --- MAIN DASHBOARD PAGE (Unchanged) ---
export default function DashboardPage() {
  const [groups, setGroups] = useState<BookingGroup[]>([]);

  const loadGroups = () => {
    // ... (Your existing loadGroups logic is unchanged)
    const raw = JSON.parse(localStorage.getItem('previousBookings') || '[]');
    const normalized: BookingGroup[] = raw.map((item: any): BookingGroup => {
      if (Array.isArray(item?.dates) || Array.isArray(item?.days)) {
        return item as BookingGroup;
      }
      // Legacy single booking -> wrap as a group
      const legacy = item as LegacyBooking;
      return {
        group_id: String(legacy.booking_id ?? `${legacy.room_id}-${legacy.booking_date}-${legacy.start_time}`),
        room_id: legacy.room_id,
        room: legacy.room,
        dates: [legacy.booking_date],
        days: [dayNameFromDateStr(legacy.booking_date)],
        start_time: toHHMM(legacy.start_time),
        end_time: toHHMM(legacy.end_time),
        booking_ids: [legacy.booking_id],
        status: 'PENDING',
      };
    });
    setGroups(normalized);
  };

  useEffect(() => {
    // ... (Your existing useEffect logic is unchanged)
    loadGroups();
    const handler = () => loadGroups();
    window.addEventListener('previousBookingsUpdated', handler);
    return () => window.removeEventListener('previousBookingsUpdated', handler);
  }, []);

  // ... (Your existing cancelGroup function is unchanged)
  const API = process.env.NEXT_PUBLIC_API_URL ?? '';
  const cancelGroup = async (g: BookingGroup) => {
    if (!confirm(`Cancel booking for ${g.room?.name || 'this room'}?`)) return;
    if (!g.booking_ids || !g.booking_ids.length) {
      alert('No booking ids to cancel');
      return;
    }

    // detect role from sessionUser
    let sessionUser: any = null;
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem('sessionUser') : null;
      if (raw) sessionUser = JSON.parse(raw);
    } catch {}
    const role = sessionUser?.role ?? null;

    // Try to call the correct bulk cancel route...
    const prefixes = ['/staff', '/registrar', '']; // order of preference
    let bulkSucceeded = false;
    for (const prefix of prefixes) {
      const url = `${API}${prefix ? prefix : ''}/bookings/cancel`;
      try {
        const body = prefix === '/staff' ? { bookingIds: g.booking_ids } : { ids: g.booking_ids };
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          bulkSucceeded = true;
          break;
        }
        const txt = await res.text().catch(() => '');
        console.warn('Bulk cancel attempt failed', url, res.status, txt);
        if (res.status === 404) continue;
        break;
      } catch (e) {
        console.warn('Bulk cancel request error', url, e);
      }
    }

    // If bulk didn't succeed, try per-id best-effort cancellations
    const failedIds: Array<number | string> = [];
    if (!bulkSucceeded) {
      for (const id of g.booking_ids) {
        let ok = false;
        const perIdAttempts = [];
        if (role === 'STAFF') perIdAttempts.push(`${API}/staff/bookings/${id}/cancel`);
        perIdAttempts.push(`${API}/bookings/${id}/cancel`); // PATCH-like endpoint
        perIdAttempts.push(`${API}/bookings/${id}`); // DELETE fallback

        for (const u of perIdAttempts) {
          try {
            const method = u.endsWith('/cancel') ? 'POST' : (u.endsWith(String(id)) ? 'DELETE' : 'POST');
            const res = await fetch(u, { method });
            if (res.ok) { ok = true; break; }
            const txt = await res.text().catch(() => '');
            console.debug('Per-id attempt failed', u, method, res.status, txt);
            if (res.status === 404) continue;
          } catch (e) {
            console.debug('Per-id request error', u, e);
          }
        }
        if (!ok) failedIds.push(id);
      }
    }

    if (failedIds.length) {
      console.error('Failed to cancel booking ids:', failedIds);
      alert(`Failed to cancel bookings: ${failedIds.join(', ')}. Check server logs / network tab for details.`);
      return;
    }

    // Success: remove from frontend cache/state
    try {
      const next = groups.filter(x => x.group_id !== g.group_id);
      setGroups(next);
      localStorage.setItem('previousBookings', JSON.stringify(next));
      window.dispatchEvent(new Event('previousBookingsUpdated'));
      window.dispatchEvent(new Event('roomsUpdated'));
      alert('Booking cancelled');
    } catch (e) {
      console.warn('Failed to update previousBookings in localStorage', e);
    }
  };


  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-4">Your Bookings</h1>

      {/* --- EXISTING BOOKINGS TABLE (Unchanged) --- */}
      <div className="overflow-x-auto rounded border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Room</th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Day(s) of Week</th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Time</th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {groups.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-sm text-gray-500">No bookings yet.</td>
              </tr>
            )}
            {groups.map(g => (
              <tr key={g.group_id}>
                <td className="px-4 py-2 text-sm text-gray-900">
                  <div className="font-medium">{g.room?.name || `Room ${g.room_id}`}</div>
                  <div className="text-gray-500">{g.room?.building}</div>
                </td>
                <td className="px-4 py-2 text-sm text-gray-900">
                  {Array.isArray(g.days) && g.days.length
                    ? g.days.join(', ')
                    : (Array.isArray(g.dates) ? Array.from(new Set(g.dates.map(dayNameFromDateStr))).join(', ') : '-')}
                </td>
                <td className="px-4 py-2 text-sm text-gray-900">
                  {toHHMM(g.start_time)}–{toHHMM(g.end_time)}
                </td>
                <td className="px-4 py-2 text-sm">
                  <button
                    onClick={() => cancelGroup(g)}
                    className="px-3 py-1.5 rounded bg-red-500 text-white hover:bg-red-600"
                  >
                    Cancel booking
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- NEW CALENDAR VIEW --- */}
      <h2 className="text-xl font-bold mt-8 mb-4">Weekly Calendar View</h2>
      <BookingCalendar groups={groups} />

    </main>
  );
}