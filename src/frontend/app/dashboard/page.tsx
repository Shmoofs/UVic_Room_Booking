'use client';

import { useEffect, useState } from 'react';

type BookingGroup = {
  group_id: string;
  room_id: number;
  room: { name: string; building: string; capacity: number };
  dates?: string[];
  days?: string[];
  start_time: string;
  end_time: string;
  booking_ids?: Array<number|string>;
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
const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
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
    // Load fresh on mount (don't clear here, let page.tsx handle session start)
    loadGroups();
    const handler = () => loadGroups();
    window.addEventListener('previousBookingsUpdated', handler);
    return () => window.removeEventListener('previousBookingsUpdated', handler);
  }, []);

  // Cancel a grouped booking: delete from backend AND frontend cache
  const API = process.env.NEXT_PUBLIC_API_URL ?? '';
  const cancelGroup = async (g: BookingGroup) => {
    if (!confirm(`Cancel booking for ${g.room?.name || 'this room'}?`)) return;

    try {
      if (API && g.booking_ids && g.booking_ids.length) {
        // Try bulk cancel endpoint
        const bulk = await fetch(`${API}/bookings/cancel`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: g.booking_ids }),
        });

        if (!bulk.ok) {
          // Fallback: delete each booking individually
          for (const id of g.booking_ids) {
            try {
              await fetch(`${API}/bookings/${id}`, { method: 'DELETE' });
            } catch (err) {
              console.error(`Failed to delete booking ${id}:`, err);
            }
          }
        }
      }
    } catch (err) {
      console.error('Failed to cancel bookings:', err);
      alert('Failed to cancel booking. Please try again.');
      return;
    }

    // Remove from frontend cache
    const next = groups.filter(x => x.group_id !== g.group_id);
    setGroups(next);
    localStorage.setItem('previousBookings', JSON.stringify(next));
    window.dispatchEvent(new Event('previousBookingsUpdated'));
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