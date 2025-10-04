'use client';

import { useEffect, useMemo, useState } from 'react';
const API = process.env.NEXT_PUBLIC_API_URL!;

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
  // Inputs: start and end as datetime-local, but backend needs date + time strings
  const [startDT, setStartDT] = useState<string>(''); // yyyy-MM-ddTHH:mm
  const [endDT, setEndDT] = useState<string>('');
  const [minCapacity, setMinCapacity] = useState<string>('');
  const [maxCapacity, setMaxCapacity] = useState<string>('');
  const [buildingNames, setBuildingNames] = useState<string[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    p.set('page', String(page));
    p.set('pageSize', String(pageSize));
    if (startDT && endDT) {
      const s = new Date(startDT);
      const e = new Date(endDT);
      p.set('date', toDateStr(s));
      p.set('start', toTimeStr(s));
      p.set('end', toTimeStr(e));
    }
    if (minCapacity) p.set('minCapacity', minCapacity);
    if (maxCapacity) p.set('maxCapacity', maxCapacity);
    if (buildingNames.length) p.set('buildings', buildingNames.join(','));
    return p.toString();
  }, [page, pageSize, startDT, endDT, minCapacity, maxCapacity, buildingNames]);

  const [roomsResp, setRoomsResp] = useState<RoomsResp | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API}/buildings`, { cache: 'no-store' });
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        // Normalize – support either [{name}] or [{building}]
        const arr = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
        const normalized: Building[] = arr.map((b: any) => ({ name: b.name ?? b.building }));
        setBuildings(normalized);
      } catch (e) {
        console.error('Failed to load buildings', e);
        setBuildings([]); // keep it an array so .map is safe
      }
    };
    load();
  }, []);

  useEffect(() => {
    fetch(`${API}/rooms?${queryString}`, { cache: 'no-store' })
      .then(r => r.json())
      .then(setRoomsResp)
      .catch(() => setRoomsResp({ data: [], total: 0, page: 1, pageSize }));
  }, [queryString]);

  const totalPages = roomsResp ? Math.ceil(roomsResp.total / roomsResp.pageSize) : 1;

  const toggleBuilding = (name: string) => {
    setBuildingNames(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]);
  };

  const clearFilters = () => {
    setStartDT('');
    setEndDT('');
    setMinCapacity('');
    setMaxCapacity('');
    setBuildingNames([]);
    setPage(1);
  };

  const book = async (room: Room) => {
    if (!startDT || !endDT) {
      alert('Choose start and end first.');
      return;
    }
    const s = new Date(startDT);
    const e = new Date(endDT);
    const res = await fetch(`${API}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: 1, // replace with your logged-in user id
        room_id: room.room_id,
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
    alert('Booked!');
    // refresh availability
    fetch(`${API}/rooms?${queryString}`).then(r => r.json()).then(setRoomsResp);
  };

  return (
    <div className="flex gap-8 p-6">
      <div className="flex-1">
        <h1 className="text-4xl font-bold mb-4">Book a Room</h1>
        <div className="border rounded">
          <div className="grid grid-cols-4 gap-2 bg-gray-100 p-3 font-semibold">
            <div>Room</div><div>Building</div><div>Capacity</div><div>Book</div>
          </div>
          <div>
            {roomsResp?.data.map((r) => (
              <div key={r.room_id} className="grid grid-cols-4 gap-2 items-center p-3 border-t">
                <div>{r.name}</div>
                <div>{r.building}</div>
                <div>{r.capacity}</div>
                <div>
                  {r.available ? (
                    <button onClick={() => book(r)} className="px-3 py-1 rounded bg-green-600 text-white hover:bg-green-700">Yes</button>
                  ) : <span className="text-red-600">No</span>}
                </div>
              </div>
            ))}
            {!roomsResp?.data.length && <div className="p-6 text-gray-500">No rooms found</div>}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-3">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-2 py-1 border rounded disabled:opacity-50">Prev</button>
          <span>Page {page} of {totalPages || 1}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="px-2 py-1 border rounded disabled:opacity-50">Next</button>
        </div>
      </div>

      <div className="w-80">
        <h2 className="text-2xl font-bold mb-4">Filters</h2>
        <div className="mb-4">
          <div className="font-semibold mb-1">Start Date and Time</div>
          <input type="datetime-local" value={startDT} onChange={e => setStartDT(e.target.value)} className="w-full border rounded p-2 mb-2" />
          <div className="font-semibold mb-1">End Date and Time</div>
          <input type="datetime-local" value={endDT} onChange={e => setEndDT(e.target.value)} className="w-full border rounded p-2" />
        </div>
        <div className="mb-4">
          <div className="font-semibold mb-1">Capacity</div>
          <div className="flex gap-2">
            <input placeholder="min" value={minCapacity} onChange={e => setMinCapacity(e.target.value)} className="w-1/2 border rounded p-2" />
            <input placeholder="max" value={maxCapacity} onChange={e => setMaxCapacity(e.target.value)} className="w-1/2 border rounded p-2" />
          </div>
        </div>
        <div className="mb-4">
          <div className="font-semibold mb-2">Buildings</div>
          <div className="flex flex-col gap-1 max-h-64 overflow-auto">
            {buildings.map(b => (
              <label key={b.name} className="flex items-center gap-2">
                <input type="checkbox" checked={buildingNames.includes(b.name)} onChange={() => toggleBuilding(b.name)} />
                <span>{b.name}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setPage(1)} className="px-3 py-2 bg-indigo-600 text-white rounded">Apply Filters</button>
          <button onClick={clearFilters} className="px-3 py-2 bg-gray-200 rounded">Clear</button>
        </div>
      </div>
    </div>
  );
}