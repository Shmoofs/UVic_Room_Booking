'use client';

import { useEffect, useMemo, useState } from 'react';
const API = process.env.NEXT_PUBLIC_API_URL ?? '';

type Building = { name: string };
type Room = { room_id: number; name: string; building: string; capacity: number; available: boolean };
type RoomsResp = { data: Room[]; total: number; page: number; pageSize: number };

// Remove this old helper (causes UTC shift)
// function toDateStr(d: Date) {
//   return d.toISOString().slice(0, 10); // YYYY-MM-DD
// }
// function toTimeStrSec(d: Date) {
//   return d.toTimeString().slice(0, 8); // HH:mm:ss
// }

// Use strictly local date/time (no UTC shift)
// Local YYYY-MM-DD
function toLocalDateStr(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
// HH:mm and HH:mm:ss
function toHHMM(hhmm: string) {
  const [h = '00', m = '00'] = hhmm.split(':');
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
function toHHMMSS(hhmm: string) {
  return `${toHHMM(hhmm)}:00`;
}
// Local ISO with numeric timezone offset: YYYY-MM-DDTHH:mm:ss±HH:MM
function toLocalIsoWithOffset(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = d.getFullYear();
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hh = pad(d.getHours());
  const mm = pad(d.getMinutes());
  const ss = pad(d.getSeconds());
  const tz = -d.getTimezoneOffset();
  const sign = tz >= 0 ? '+' : '-';
  const tzH = pad(Math.trunc(Math.abs(tz) / 60));
  const tzM = pad(Math.abs(tz) % 60);
  return `${y}-${m}-${day}T${hh}:${mm}:${ss}${sign}${tzH}:${tzM}`;
}
// Local ISO without timezone: YYYY-MM-DDTHH:mm:ss
function toLocalIsoNoTz(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = d.getFullYear();
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hh = pad(d.getHours());
  const mm = pad(d.getMinutes());
  const ss = pad(d.getSeconds());
  return `${y}-${m}-${day}T${hh}:${mm}:${ss}`;
}

export default function RoomsPage() {
  // FILTER state (top of page)
  const [filterDays, setFilterDays] = useState<string[]>([]);
  const [filterTime, setFilterTime] = useState<{ start: string; end: string }>({ start: '09:00', end: '10:00' });

  // BOOKING (modal) state — separate from filters
  const [bookingDays, setBookingDays] = useState<string[]>([]);
  const [bookingTime, setBookingTime] = useState<{ start: string; end: string }>({ start: '09:00', end: '10:00' });

  // Applied filters
  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [maxCapacity, setMaxCapacity] = useState<number>(0);

  // ADD: draft inputs for controlled capacity fields
  const [draftMinCapacity, setDraftMinCapacity] = useState<string>('');
  const [draftMaxCapacity, setDraftMaxCapacity] = useState<string>('');

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [roomsResp, setRoomsResp] = useState<RoomsResp>({ data: [], total: 0, page: 1, pageSize });
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Confirmation modal state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    p.set('page', String(page));
    p.set('pageSize', String(pageSize));
    if (minCapacity && !Number.isNaN(minCapacity)) p.set('minCapacity', String(minCapacity));
    if (maxCapacity && !Number.isNaN(maxCapacity)) p.set('maxCapacity', String(maxCapacity));
    return p.toString();
  }, [page, pageSize, minCapacity, maxCapacity]);

  // Helper to load rooms (re-usable after booking)
  const loadRooms = async (signal?: AbortSignal) => {
    if (!API) {
      setError('Missing backend URL (NEXT_PUBLIC_API_URL)');
      setRoomsResp({ data: [], total: 0, page: 1, pageSize });
      return;
    }
    setLoadingRooms(true);
    setError(null);
    try {
      const res = await fetch(`${API}/rooms?${queryString}`, { cache: 'no-store', signal });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `${res.status}`);
      }
      const json = await res.json();
      if (Array.isArray(json)) {
        setRoomsResp({ data: json, total: json.length, page: page, pageSize });
      } else {
        setRoomsResp({
          data: Array.isArray(json.data) ? json.data : [],
          total: typeof json.total === 'number' ? json.total : Array.isArray(json.data) ? json.data.length : 0,
          page: typeof json.page === 'number' ? json.page : page,
          pageSize: typeof json.pageSize === 'number' ? json.pageSize : pageSize,
        });
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      console.error('Failed to load rooms', e);
      setError(String(e?.message ?? e));
      setRoomsResp({ data: [], total: 0, page: 1, pageSize });
    } finally {
      setLoadingRooms(false);
    }
  };

  // Load rooms when queryString changes
  useEffect(() => {
    const ac = new AbortController();
    loadRooms(ac.signal);
    return () => ac.abort();
  }, [queryString]);

  const totalPages = roomsResp ? Math.max(1, Math.ceil(roomsResp.total / roomsResp.pageSize)) : 1;

  // If missing, keep these helpers:
  const applyFilters = () => {
    setMinCapacity(parseInt(draftMinCapacity) || 0);
    setMaxCapacity(parseInt(draftMaxCapacity) || 0);
    setPage(1);
  };

  const clearFilters = () => {
    setDraftMinCapacity('');
    setDraftMaxCapacity('');
    setMinCapacity(0);
    setMaxCapacity(0);
    setPage(1);
  };

  // Open confirmation modal (reset modal selections each time)
  const handleBookClick = (room: Room) => {
    setSelectedRoom(room);
    setBookingDays([]); // decoupled from filterDays
    setBookingTime({ start: '09:00', end: '10:00' }); // decoupled from filterTime
    setShowConfirmModal(true);
  };

  // Confirm and book the room (use bookingDays/bookingTime only)
  const confirmBooking = async () => {
    if (!selectedRoom) return;
    if (!API) {
      alert('Backend URL not configured. Set NEXT_PUBLIC_API_URL.');
      setShowConfirmModal(false);
      return;
    }

    const [sh, sm] = bookingTime.start.split(':').map(Number);
    const [eh, em] = bookingTime.end.split(':').map(Number);
    if ([sh, sm, eh, em].some(n => Number.isNaN(n)) || eh * 60 + em <= sh * 60 + sm) {
      alert('End time must be after start time.');
      return;
    }
    if (!bookingDays.length) {
      alert('Select at least one day.');
      return;
    }

    // One payload using modal selections only
    const payload = {
      user_id: 1,
      room_id: Number(selectedRoom.room_id),
      days: bookingDays,                       // ["Monday","Tuesday", ...]
      start_time: toHHMM(bookingTime.start),   // "HH:mm"
      end_time: toHHMM(bookingTime.end),       // "HH:mm"
      attendees: 1,
    };

    try {
      const res = await fetch(`${API}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        console.error('Create booking failed:', res.status, txt);
        alert(`Failed: ${txt || res.status}`);
        return;
      }

      const json = await res.json().catch(() => null);
      const created = Array.isArray(json?.data) ? json.data : (json ? [json] : []);

      const existing = JSON.parse(localStorage.getItem('previousBookings') || '[]');
      for (const b of created) {
        existing.unshift({
          booking_id: b?.booking_id ?? Date.now(),
          room_id: payload.room_id,
          booking_date: b?.booking_date,
          start_time: b?.start_time,
          end_time: b?.end_time,
          room: {
            name: selectedRoom.name,
            building: selectedRoom.building,
            capacity: selectedRoom.capacity,
          },
        });
      }
      localStorage.setItem('previousBookings', JSON.stringify(existing));
      window.dispatchEvent(new Event('previousBookingsUpdated'));

      alert('Room booked successfully!');
      setShowConfirmModal(false);
      setSelectedRoom(null);
    } catch (err: any) {
      console.error('Booking failed', err);
      alert(`Booking failed: ${err?.message ?? err}`);
    }
  };

  // Cancel booking
  const cancelBooking = () => {
    setShowConfirmModal(false);
    setSelectedRoom(null);
  };

  return (
    <div className="container mx-auto p-4">
      {/* FILTER: Days row at the top (horizontal) */}
      <div className="mb-4">
        <div className="text-sm font-semibold mb-2">Select Days (Filters):</div>
        <div className="flex gap-3">
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(day => (
            <label key={day} className="inline-flex items-center gap-2 px-3 py-2 border rounded cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                className="accent-indigo-600"
                checked={filterDays.includes(day)}
                onChange={() => {
                  setFilterDays(prev =>
                    prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
                  );
                }}
              />
              <span>{day}</span>
            </label>
          ))}
        </div>
      </div>

      <h1 className="text-2xl font-bold mb-4">Book a Room</h1>

      {error && <div className="mb-3 text-red-600">Error: {error}</div>}

      {/* FILTER: Time selection */}
      <div className="mb-4">
        <h2 className="font-semibold">Select Time (Filters):</h2>
        <label className="block mb-2">
          Start Time:
          <input
            type="time"
            value={filterTime.start}
            onChange={e => setFilterTime(prev => ({ ...prev, start: e.target.value }))}
            className="border rounded p-2 mt-1"
          />
        </label>
        <label className="block mb-2">
          End Time:
          <input
            type="time"
            value={filterTime.end}
            onChange={e => setFilterTime(prev => ({ ...prev, end: e.target.value }))}
            className="border rounded p-2 mt-1"
          />
        </label>
      </div>

      {/* Capacity group */}
      <div className="mb-6 flex flex-wrap items-start gap-6">
        <div className="flex flex-col gap-2 min-w-[160px]">
          <div className="font-semibold mb-1">Capacity</div>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              value={draftMinCapacity}
              onChange={e => setDraftMinCapacity(e.target.value)}
              placeholder="Min"
              className="w-1/2 border rounded p-2"
            />
            <input
              type="number"
              min="0"
              value={draftMaxCapacity}
              onChange={e => setDraftMaxCapacity(e.target.value)}
              placeholder="Max"
              className="w-1/2 border rounded p-2"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-end gap-2">
          <button onClick={applyFilters} className="px-3 py-2 bg-indigo-600 text-white rounded">Apply Filters</button>
          <button onClick={clearFilters} className="px-3 py-2 bg-gray-200 rounded">Clear</button>
        </div>
      </div>

      {/* Rooms table */}
      <div className="mt-4">
        <table className="min-w-full border-collapse border border-gray-300">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 px-4 py-2">Room</th>
              <th className="border border-gray-300 px-4 py-2">Building</th>
              <th className="border border-gray-300 px-4 py-2">Capacity</th>
              <th className="border border-gray-300 px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {roomsResp.data.map((room) => (
              <tr key={room.room_id}>
                <td className="border border-gray-300 px-4 py-2">{room.name}</td>
                <td className="border border-gray-300 px-4 py-2">{room.building}</td>
                <td className="border border-gray-300 px-4 py-2">
                  <span className="bg-gray-100 px-2 py-1 rounded">
                    Capacity: {room.capacity}
                  </span>
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  <button
                    className="bg-blue-500 text-white px-4 py-1 rounded hover:bg-blue-600"
                    onClick={() => handleBookClick(room)}
                  >
                    Book
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-2 mt-3">
        <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-2 py-1 border rounded disabled:opacity-50">Prev</button>
        <span>Page {page} of {totalPages || 1}</span>
        <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="px-2 py-1 border rounded disabled:opacity-50">Next</button>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && selectedRoom && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Confirm Room Reservation?</h2>
            <div className="mb-4 space-y-3">
              <div>
                <p><strong>Room:</strong> {selectedRoom.name}</p>
                <p><strong>Building:</strong> {selectedRoom.building}</p>
                <p><strong>Capacity:</strong> {selectedRoom.capacity}</p>
              </div>

              <div className="border-t pt-3">
                <h3 className="font-semibold mb-2">Select Days:</h3>
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(day => (
                  <label key={day} className="inline-flex items-center">
                    <input
                      type="checkbox"
                      checked={bookingDays.includes(day)}
                      onChange={() => {
                        setBookingDays(prev =>
                          prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
                        );
                      }}
                      className="mr-2"
                    />
                    {day}
                  </label>
                ))}
              </div>

              <div className="border-t pt-3">
                <h3 className="font-semibold mb-2">Select Time:</h3>
                <label className="block mb-2">
                  Start Time:
                  <input
                    type="time"
                    value={bookingTime.start}
                    onChange={e => setBookingTime(prev => ({ ...prev, start: e.target.value }))}
                    className="border rounded p-2 mt-1"
                  />
                </label>
                <label className="block mb-2">
                  End Time:
                  <input
                    type="time"
                    value={bookingTime.end}
                    onChange={e => setBookingTime(prev => ({ ...prev, end: e.target.value }))}
                    className="border rounded p-2 mt-1"
                  />
                </label>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={cancelBooking} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button>
              <button onClick={confirmBooking} className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">Yes, Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}