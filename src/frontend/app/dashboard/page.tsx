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


  return (
    <div className="flex gap-8 p-6">
      <div className="flex-1">
        <div className="flex grow flex-row justify-between space-x-2 md:flex-col md:space-x-0 md:space-y-2">
        <h1 className="text-4xl font-bold mb-4">Today's Room Bookings</h1>
        <div className="border rounded">
          <div className="grid grid-cols-4 gap-2 bg-gray-100 p-3 font-semibold">
            <div>Room</div><div>Building</div><div>Capacity</div><div>Start Day & Time</div>
          </div>
          <div>
            {roomsResp?.data.map((r) => (
              <div key={r.room_id} className="grid grid-cols-4 gap-2 items-center p-3 border-t">
                <div>{r.name}</div>
                <div>{r.building}</div>
                <div>{r.capacity}</div>
                <div>
                 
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
      </div> 
    <div className="flex gap-8 p-6"></div>
       <h1 className="text-4xl font-bold mb-4">Previous Room Bookings</h1>
       <div className="border rounded">
          <div className="grid grid-cols-4 gap-2 bg-gray-100 p-3 font-semibold">
            <div>Room</div><div>Building</div><div>Capacity</div><div>Start Day & Time</div>
          </div>
          <div>
            {roomsResp?.data.map((r) => (
              <div key={r.room_id} className="grid grid-cols-4 gap-2 items-center p-3 border-t">
                <div>{r.name}</div>
                <div>{r.building}</div>
                <div>{r.capacity}</div>
                <div>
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
    </div>

  );

  
}