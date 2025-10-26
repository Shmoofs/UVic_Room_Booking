'use client';

import { useEffect, useState } from 'react';

type PreviousBooking = {
  booking_id: number | string;
  room_id: number;
  booking_date: string; // YYYY-MM-DD
  start_time: string;   // HH:mm
  end_time: string;     // HH:mm
  room: {
    name: string;
    building: string;
    capacity: number;
  };
};

export default function RoomsPage() {
  const [prevBookings, setPrevBookings] = useState<PreviousBooking[]>([]);

  useEffect(() => {
    // Clear previous bookings once per full app load (first time this page mounts)
    if (!sessionStorage.getItem('prevBookingsCleared')) {
      localStorage.removeItem('previousBookings');
      sessionStorage.setItem('prevBookingsCleared', '1');
    }

    // Load current list
    const load = () => {
      const arr: PreviousBooking[] = JSON.parse(localStorage.getItem('previousBookings') || '[]');
      setPrevBookings(arr);
    };

    load();

    // Update when other parts of the app add bookings
    const onUpdated = () => load();
    window.addEventListener('storage', onUpdated);
    window.addEventListener('previousBookingsUpdated', onUpdated as EventListener);

    return () => {
      window.removeEventListener('storage', onUpdated);
      window.removeEventListener('previousBookingsUpdated', onUpdated as EventListener);
    };
  }, []);

  function fmtTime(t: string) {
    // Accept "HH:mm" or "HH:mm:ss" and display "HH:mm"
    const [h, m] = t.split(':');
    return `${h?.padStart(2,'0') ?? '00'}:${m?.padStart(2,'0') ?? '00'}`;
  }
  function formatDateTime(date: string, time: string) {
    try {
      const hhmm = fmtTime(time);
      return new Date(`${date}T${hhmm}:00`).toLocaleString();
    } catch {
      return `${date} ${fmtTime(time)}`;
    }
  };

  return (
    <div className="flex gap-8 p-6">
      <div className="flex-1">
        <h1 className="text-4xl font-bold mb-4">Previous Room Bookings</h1>

        <div className="border rounded">
          <div className="grid grid-cols-5 gap-2 bg-gray-100 p-3 font-semibold">
            <div>Room</div>
            <div>Building</div>
            <div>Capacity</div>
            <div>Start Day & Time</div>
            <div>End Time</div>
          </div>
          <div>
            {prevBookings.map((b) => (
              <div key={b.booking_id} className="grid grid-cols-5 gap-2 items-center p-3 border-t">
                <div>{b.room.name}</div>
                <div>{b.room.building}</div>
                <div>{b.room.capacity}</div>
                <div>{formatDateTime(b.booking_date, b.start_time)}</div>
                <div>{b.end_time}</div>
              </div>
            ))}
            {!prevBookings.length && (
              <div className="p-6 text-gray-500 text-center">No bookings found</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}