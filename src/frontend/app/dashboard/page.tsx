'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/app/lib/api';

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

export default function DashboardPage() {
  const [groups, setGroups] = useState<BookingGroup[]>([]);

  const loadGroups = () => {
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
    loadGroups();
    const handler = () => loadGroups();
    window.addEventListener('previousBookingsUpdated', handler);
    return () => window.removeEventListener('previousBookingsUpdated', handler);
  }, []);

  // Cancel a grouped booking: delete from backend AND frontend cache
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

    // Try to call the correct bulk cancel route. some backends use /staff, /registrar or generic /bookings/cancel.
    // We'll probe likely prefixes and payload shapes in order; if 404 returned we'll try next.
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
        // if 404, try next prefix; otherwise log and fall through to per-id fallback
        const txt = await res.text().catch(() => '');
        console.warn('Bulk cancel attempt failed', url, res.status, txt);
        if (res.status === 404) continue;
        // non-404 failure -> stop trying bulk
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
        // try role-specific per-id routes first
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

    // Success: remove from frontend cache/state and notify other parts of the app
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
    </main>
  );
}