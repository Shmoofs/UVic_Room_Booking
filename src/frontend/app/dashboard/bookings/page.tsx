'use client';

import { useEffect, useMemo, useState } from 'react';
const API = process.env.NEXT_PUBLIC_API_URL ?? '';

type Building = { name: string };
type Room = { room_id: number; name: string; building: string; capacity: number; available: boolean };
type RoomsResp = { data: Room[]; total: number; page: number; pageSize: number };

function toDateStr(d: Date) {
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
}
function toTimeStr(d: Date) {
  return d.toTimeString().slice(0, 5); // HH:mm
}

export default function RoomsPage() {
  // Applied filters (used for actual API queries)
  const [startDT, setStartDT] = useState<string>('');
  const [endDT, setEndDT] = useState<string>('');
  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [maxCapacity, setMaxCapacity] = useState<number>(0);

  // Draft filters (user input, not applied until button click)
  const [draftStartDT, setDraftStartDT] = useState<string>('');
  const [draftEndDT, setDraftEndDT] = useState<string>('');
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
  
  // Booking date/time (separate from filters)
  const [bookingStartDT, setBookingStartDT] = useState<string>('');
  const [bookingEndDT, setBookingEndDT] = useState<string>('');

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    p.set('page', String(page));
    p.set('pageSize', String(pageSize));
    if (startDT && endDT) {
      const s = new Date(startDT);
      const e = new Date(endDT);
      if (!isNaN(s.getTime()) && !isNaN(e.getTime())) {
        p.set('date', toDateStr(s));
        p.set('start', toTimeStr(s));
        p.set('end', toTimeStr(e));
      }
    }
    if (minCapacity && !Number.isNaN(minCapacity)) p.set('minCapacity', String(minCapacity));
    if (maxCapacity && !Number.isNaN(maxCapacity)) p.set('maxCapacity', String(maxCapacity));
    return p.toString();
  }, [page, pageSize, startDT, endDT, minCapacity, maxCapacity]);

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

  // Apply filters - copy draft values to actual filter state
  const applyFilters = () => {
    setStartDT(draftStartDT);
    setEndDT(draftEndDT);
    setMinCapacity(parseInt(draftMinCapacity) || 0);
    setMaxCapacity(parseInt(draftMaxCapacity) || 0);
    setPage(1);
  };

  // Clear filters - reset both draft and actual filter state
  const clearFilters = () => {
    setDraftStartDT('');
    setDraftEndDT('');
    setDraftMinCapacity('');
    setDraftMaxCapacity('');
    setStartDT('');
    setEndDT('');
    setMinCapacity(0);
    setMaxCapacity(0);
    setPage(1);
  };

  // Open confirmation modal
  const handleBookClick = (room: Room) => {
    setSelectedRoom(room);
    // Pre-fill with filter dates if they exist
    setBookingStartDT(startDT || '');
    setBookingEndDT(endDT || '');
    setShowConfirmModal(true);
  };

  // Confirm and book the room
  const confirmBooking = async () => {
    if (!selectedRoom) return;

    if (!API) {
      alert('Backend URL not configured. Set NEXT_PUBLIC_API_URL.');
      setShowConfirmModal(false);
      return;
    }

    if (!bookingStartDT || !bookingEndDT) {
      alert('Please select start and end date/time.');
      return;
    }

    const s = new Date(bookingStartDT);
    const e = new Date(bookingEndDT);
    if (isNaN(s.getTime()) || isNaN(e.getTime())) {
      alert('Invalid start or end time.');
      return;
    }

    if (e <= s) {
      alert('End time must be after start time.');
      return;
    }

    try {
      const res = await fetch(`${API}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // TODO: replace with real authenticated user id
          user_id: 1,
          room_id: selectedRoom.room_id,
          booking_date: toDateStr(s),
          start_time: toTimeStr(s),
          end_time: toTimeStr(e),
          attendees: 1,
        }),
      });
      if (!res.ok) {
        const msg = await res.text();
        alert(`Failed: ${msg}`);
        return;
      }
      
      alert('Room booked successfully!');
      setShowConfirmModal(false);
      setSelectedRoom(null);
      setBookingStartDT('');
      setBookingEndDT('');
      
      // Refresh room availability
      await loadRooms();
    } catch (err: any) {
      console.error('Booking failed', err);
      alert(`Booking failed: ${err?.message ?? err}`);
    }
  };

  // Cancel booking
  const cancelBooking = () => {
    setShowConfirmModal(false);
    setSelectedRoom(null);
    setBookingStartDT('');
    setBookingEndDT('');
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Book a Room</h1>

      {error && <div className="mb-3 text-red-600">Error: {error}</div>}

      {/* Filters above the table, arranged horizontally */}
      <div className="mb-6 flex flex-wrap items-start gap-6">
        {/* Date/time group */}
        <div className="flex flex-col gap-2 min-w-[260px]">
          <div className="font-semibold mb-1">Start Date and Time</div>
          <input
            type="datetime-local"
            value={draftStartDT}
            onChange={e => setDraftStartDT(e.target.value)}
            className="w-full border rounded p-2"
          />
          <div className="font-semibold mb-1 mt-2">End Date and Time</div>
          <input
            type="datetime-local"
            value={draftEndDT}
            onChange={e => setDraftEndDT(e.target.value)}
            className="w-full border rounded p-2"
          />
        </div>

        {/* Capacity group */}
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
                <label className="block mb-2">
                  <strong>Start Date and Time:</strong>
                  <input
                    type="datetime-local"
                    value={bookingStartDT}
                    onChange={e => setBookingStartDT(e.target.value)}
                    className="w-full border rounded p-2 mt-1"
                    required
                  />
                </label>
                
                <label className="block mb-2">
                  <strong>End Date and Time:</strong>
                  <input
                    type="datetime-local"
                    value={bookingEndDT}
                    onChange={e => setBookingEndDT(e.target.value)}
                    className="w-full border rounded p-2 mt-1"
                    required
                  />
                </label>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={cancelBooking}
                className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={confirmBooking}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Yes, Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}