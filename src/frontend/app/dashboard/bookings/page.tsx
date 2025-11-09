"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/app/lib/api";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
/* use fetch(`${API}/api/rooms?...`) if backend exposes /api/rooms */

type Building = { name: string };
type Room = {
  room_id: number;
  name: string;
  building: string;
  capacity: number;
  available: boolean;
};
type RoomsResp = {
  data: Room[];
  total: number;
  page: number;
  pageSize: number;
};

// Use strictly local date/time (no UTC shift)
// Local YYYY-MM-DD
function toLocalDateStr(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
// HH:mm and HH:mm:ss
function toHHMM(hhmm: string) {
  const [h = "00", m = "00"] = hhmm.split(":");
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
function toHHMMSS(hhmm: string) {
  return `${toHHMM(hhmm)}:00`;
}

const DEFAULT_PAGE_SIZE = 10;

export default function RoomsPage() {
  // FILTER state (top of page)
  const [filterDays, setFilterDays] = useState<string[]>([]);
  const [filterTime, setFilterTime] = useState<{ start: string; end: string }>({
    start: "09:00",
    end: "10:00",
  });

  // ----- START: BUILDING FILTER STATE -----
  const [allBuildings, setAllBuildings] = useState<string[]>([]);
  const [filterBuildings, setFilterBuildings] = useState<string[]>([]);
  const [appliedBuildings, setAppliedBuildings] = useState<string[]>([]);
  // ----- END: BUILDING FILTER STATE -----

  // BOOKING (modal) state — separate from filters
  const [bookingDays, setBookingDays] = useState<string[]>([]);
  const [bookingTime, setBookingTime] = useState<{
    start: string;
    end: string;
  }>({ start: "09:00", end: "10:00" });

  // ----- *** NEW: ATTENDEES STATE *** -----
  const [bookingAttendees, setBookingAttendees] = useState<string>("1");
  const [bookingDate, setBookingDate] = useState<string>(
    toLocalDateStr(new Date()),
  );
  // capacity filter state
  const [minCapInput, setMinCapInput] = useState<string>("");
  const [maxCapInput, setMaxCapInput] = useState<string>("");
  const [minCapacity, setMinCapacity] = useState<number | undefined>(undefined);
  const [maxCapacity, setMaxCapacity] = useState<number | undefined>(undefined);
  const [pageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const [roomsResp, setRoomsResp] = useState<RoomsResp>({
    data: [],
    total: 0,
    page: 1,
    pageSize,
  });
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Confirmation modal state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  // keep an in-memory copy of previousBookings so UI updates immediately
  const [previousBookings, setPreviousBookings] = useState<any[]>(() => {
    try {
      const raw =
        typeof window !== "undefined"
          ? localStorage.getItem("previousBookings")
          : null;
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // keep localStorage and local state in sync when other parts update previousBookings
  useEffect(() => {
    const handler = () => {
      try {
        const raw = localStorage.getItem("previousBookings") || "[]";
        setPreviousBookings(
          Array.isArray(JSON.parse(raw)) ? JSON.parse(raw) : [],
        );
      } catch {
        setPreviousBookings([]);
      }
    };
    window.addEventListener("previousBookingsUpdated", handler);
    return () => window.removeEventListener("previousBookingsUpdated", handler);
  }, []);

  // Build query params dynamically (don't use useMemo)
  const buildQuery = () => {
    const p = new URLSearchParams();
    p.set("page", "1"); // Hardcoded to page 1
    p.set("pageSize", String(pageSize));
    // NOTE: Capacity and Building filters are applied CLIENT-SIDE
    return p.toString();
  };

  // determine route based on user role (STAFF uses registrar routes)
  const getRoomsRoute = () => {
    try {
      const raw = localStorage.getItem("sessionUser");
      if (!raw) return "/rooms";
      const user = JSON.parse(raw);
      if (user?.role === "STAFF") return "/registrar/rooms";
      return "/rooms";
    } catch {
      return "/rooms";
    }
  };

  // determine booking route based on role
  const getBookingRoute = () => {
    try {
      const raw = localStorage.getItem("sessionUser");
      if (!raw) return "/bookings";
      const user = JSON.parse(raw);
      if (user?.role === "STAFF") return "/staff/bookings";
      if (user?.role === "REGISTRAR") return "/registrar/bookings";
      return "/bookings";
    } catch {
      return "/bookings";
    }
  };

  // dedupe rooms by room_id and preserve order
  const dedupeRooms = (arr: Room[] = []) => {
    const map = new Map<number, Room>();
    for (const r of arr) {
      if (!map.has(r.room_id)) map.set(r.room_id, r);
    }
    return Array.from(map.values());
  };

  // ----- useEffect to fetch building list -----
  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        const route = getRoomsRoute(); // This will be '/rooms' or '/registrar/rooms'
        const url = `${API}${route}/buildings`; // Matches the new backend endpoint
        const res = await apiFetch(url);
        if (!res.ok) throw new Error("Failed to fetch buildings");
        const data = await res.json();
        if (Array.isArray(data)) {
          setAllBuildings(data);
        }
      } catch (e) {
        console.error("Failed to load building list", e);
      }
    };
    fetchBuildings();
  }, []);

  // Helper to fetch rooms from API and update state.
  const fetchRooms = async (signal?: AbortSignal) => {
    if (!API) {
      setError("Missing backend URL (NEXT_PUBLIC_API_URL)");
      setRoomsResp({ data: [], total: 0, page: 1, pageSize });
      return;
    }
    setLoadingRooms(true);
    setError(null);
    try {
      const qs = buildQuery();
      const route = getRoomsRoute();
      const url = `${API}${route}${qs ? `?${qs}` : ""}`;
      const res = await apiFetch(url, signal ? { signal } : {});
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `${res.status}`);
      }

      const json = await res.json();
      const dataArr: Room[] = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json)
          ? json
          : [];

      // Filter 1: Capacity (using the 'applied' state)
      const capacityFilteredData = dataArr.filter(
        (r) =>
          (minCapacity === undefined || r.capacity >= minCapacity) &&
          (maxCapacity === undefined || r.capacity <= maxCapacity),
      );

      // Filter 2: Buildings (using the 'applied' state)
      const buildingFilteredData =
        appliedBuildings.length > 0
          ? capacityFilteredData.filter((r) => {
              const roomCode = r.name.substring(0, 3); // Extract first 3 chars
              return appliedBuildings.includes(roomCode); // Check if it's in the selected list
            })
          : capacityFilteredData;

      const total =
        typeof json?.total === "number"
          ? json.total
          : buildingFilteredData.length || 0;
      const serverPage = typeof json?.page === "number" ? json.page : 1;
      const serverPageSize =
        typeof json?.pageSize === "number" ? json.pageSize : pageSize;

      // Set state with the *final filtered* data
      setRoomsResp({
        data: buildingFilteredData,
        total,
        page: serverPage,
        pageSize: serverPageSize,
      });
    } catch (e: any) {
      if (e?.name === "AbortError") return;
      console.error("Failed to fetch rooms", e);
      setError(String(e?.message ?? e));
      setRoomsResp({ data: [], total: 0, page: 1, pageSize });
    } finally {
      setLoadingRooms(false);
    }
  };

  // Fetch rooms whenever page, filters or pageSize change
  useEffect(() => {
    const ac = new AbortController();
    fetchRooms(ac.signal);
    return () => ac.abort();
  }, [pageSize, minCapacity, maxCapacity, appliedBuildings]);

  // listen for external events (cancels) so we can reload room availability immediately
  useEffect(() => {
    const handler = () => {
      const ac = new AbortController();
      fetchRooms(ac.signal);
    };
    window.addEventListener("roomsUpdated", handler);
    return () => window.removeEventListener("roomsUpdated", handler);
  }, [pageSize, minCapacity, maxCapacity, appliedBuildings]);

  const applyFilters = () => {
    const minV = Number.parseInt(minCapInput, 10);
    const maxV = Number.parseInt(maxCapInput, 10);
    const appliedMin = Number.isFinite(minV) && minV > 0 ? minV : undefined;
    const appliedMax = Number.isFinite(maxV) && maxV > 0 ? maxV : undefined;

    setMinCapacity(appliedMin);
    setMaxCapacity(appliedMax);

    // Apply the building filter state
    setAppliedBuildings(filterBuildings);
  };

  const clearFilters = () => {
    setMinCapInput("");
    setMaxCapInput("");
    setMinCapacity(undefined);
    setMaxCapacity(undefined);

    // Clear building filter state
    setFilterBuildings([]);
    setAppliedBuildings([]);
  };

  // Open confirmation modal (reset modal selections each time)
  const handleBookClick = (room: Room) => {
    setSelectedRoom(room);
    setBookingDate(toLocalDateStr(new Date())); // reset to today each time modal opens
    setBookingDays([]); // decoupled from filterDays
    setBookingTime({ start: "09:00", end: "10:00" }); // decoupled from filterTime
    setBookingAttendees("1"); // <-- Reset attendees
    setShowConfirmModal(true);
  };

  // Confirm and book the room (use bookingDays/bookingTime only)
  const confirmBooking = async () => {
    if (!selectedRoom) return;
    if (!API) {
      alert("Backend URL not configured. Set NEXT_PUBLIC_API_URL.");
      setShowConfirmModal(false);
      return;
    }

    const [sh, sm] = bookingTime.start.split(":").map(Number);
    const [eh, em] = bookingTime.end.split(":").map(Number);
    if (
      [sh, sm, eh, em].some((n) => Number.isNaN(n)) ||
      eh * 60 + em <= sh * 60 + sm
    ) {
      alert("End time must be after start time.");
      return;
    }
    if (!bookingDate) {
      alert("Please select a date.");
      return;
    }

    // --- New validation for attendees ---
    const attendeesNum = Number.parseInt(bookingAttendees, 10);
    if (Number.isNaN(attendeesNum) || attendeesNum <= 0) {
      alert("Please enter a valid number of attendees (1 or more).");
      return;
    }
    if (attendeesNum > selectedRoom.capacity) {
      if (
        !confirm(
          `Warning: Attendees (${attendeesNum}) exceeds room capacity (${selectedRoom.capacity}).\n\nDo you want to proceed anyway?`,
        )
      ) {
        return;
      }
    }
    // --- End of new validation ---

    let sessionUser: any = null;
    try {
      const raw =
        typeof window !== "undefined"
          ? localStorage.getItem("sessionUser")
          : null;
      if (raw) sessionUser = JSON.parse(raw);
    } catch {
      sessionUser = null;
    }

    const payload = {
      user_id: sessionUser?.id ?? null,
      room_id: Number(selectedRoom.room_id),
      days: [bookingDate],
      start_time: toHHMM(bookingTime.start),
      end_time: toHHMM(bookingTime.end),
      attendees: attendeesNum, // <-- ADDED ATTENDEES
    };

    try {
      const route = getBookingRoute();
      const url = `${API}${route}`;
      const res = await apiFetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 409) {
        const body = await res.json().catch(() => null);
        const msg =
          (body && (body.message || body)) ||
          "Room already reserved, please try another room or time";
        alert(msg);
        return;
      }

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        alert(`Failed to create booking: ${txt || res.status}`);
        return;
      }

      alert("Booking created successfully");

      const json = await res.json().catch(() => null);
      const createdArr = Array.isArray(json?.data) ? json.data : null;

      const bookingIds = createdArr
        ? createdArr.map((b: any) => b.booking_id ?? b.id ?? `${Date.now()}`)
        : bookingDays.map((_, i) => `${Date.now()}-${i}`);

      const newGroup: any = {
        group_id: bookingIds.join("-"),
        room_id: selectedRoom.room_id,
        room: {
          name: selectedRoom.name,
          building: selectedRoom.building,
          capacity: selectedRoom.capacity,
        },
        date: bookingDate,
        start_time: toHHMM(bookingTime.start),
        end_time: toHHMM(bookingTime.end),
        booking_ids: bookingIds,
        status: "PENDING",
      };

      try {
        const prevRaw = localStorage.getItem("previousBookings") || "[]";
        const prev = Array.isArray(JSON.parse(prevRaw))
          ? JSON.parse(prevRaw)
          : [];
        prev.unshift(newGroup);
        localStorage.setItem("previousBookings", JSON.stringify(prev));
        window.dispatchEvent(new Event("previousBookingsUpdated"));
      } catch (e) {
        console.warn("Failed to persist booking to previousBookings", e);
      }

      await fetchRooms();
      setShowConfirmModal(false);
      setSelectedRoom(null);
    } catch (err: any) {
      console.error("Booking failed", err);
      alert(err?.message || "Failed to create booking");
    }
  };

  // Cancel booking (attempt to remove associated persisted booking(s) from backend + localStorage)
  const cancelBooking = async () => {
    setShowConfirmModal(false);
    if (!selectedRoom) {
      setSelectedRoom(null);
      return;
    }

    try {
      const prevRaw = localStorage.getItem("previousBookings") || "[]";
      const prev = Array.isArray(JSON.parse(prevRaw))
        ? JSON.parse(prevRaw)
        : [];

      const match = prev.find(
        (g: any) =>
          Number(g.room_id) === Number(selectedRoom.room_id) &&
          g.start_time === toHHMM(bookingTime.start) &&
          g.end_time === toHHMM(bookingTime.end) &&
          Array.isArray(g.days) &&
          Array.isArray(bookingDays) &&
          g.days.length === bookingDays.length &&
          bookingDays.every((d) => g.days.includes(d)),
      );

      if (
        !match ||
        !Array.isArray(match.booking_ids) ||
        !match.booking_ids.length
      ) {
        setSelectedRoom(null);
        return;
      }

      const url = `${API}/staff/bookings/cancel`;
      const res = await apiFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingIds: match.booking_ids }),
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        alert(`Failed to cancel booking: ${txt || res.status}`);
        setSelectedRoom(null);
        return;
      }

      const updated = prev.filter((g: any) => g.group_id !== match.group_id);
      localStorage.setItem("previousBookings", JSON.stringify(updated));
      setPreviousBookings(updated);
      window.dispatchEvent(new Event("previousBookingsUpdated"));
      window.dispatchEvent(new Event("roomsUpdated"));
    } catch (err: any) {
      console.error("cancelBooking failed", err);
      alert(err?.message || "Failed to cancel booking");
    } finally {
      setSelectedRoom(null);
    }
  };

  // Cancel handler for a booking group (simplified legacy logic but prefer staff endpoint when available)
  const cancelBookingGroup = async (group: any) => {
    if (
      !group ||
      !Array.isArray(group.booking_ids) ||
      !group.booking_ids.length
    ) {
      alert("No booking ids available to cancel");
      return;
    }

    if (!confirm("Are you sure you want to cancel this booking?")) return;

    // detect role from sessionUser
    let sessionUser: any = null;
    try {
      const raw =
        typeof window !== "undefined"
          ? localStorage.getItem("sessionUser")
          : null;
      if (raw) sessionUser = JSON.parse(raw);
    } catch {}
    const role = sessionUser?.role ?? null;

    try {
      // prefer staff bulk cancel when staff role present
      if (API && role === "STAFF") {
        const res = await apiFetch(`${API}/staff/bookings/cancel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingIds: group.booking_ids }),
        });
        if (!res.ok) throw new Error("Staff bulk cancel failed");
      } else if (API) {
        // try generic bulk cancel endpoint (legacy)
        const res = await apiFetch(`${API}/bookings/cancel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: group.booking_ids }),
        });
        if (!res.ok) throw new Error("Generic bulk cancel failed");
      }
    } catch (bulkErr) {
      // fallback: delete each booking individually (best-effort)
      for (const id of group.booking_ids) {
        try {
          // staff per-id cancel
          if (API && role === "STAFF") {
            const r = await apiFetch(`${API}/staff/bookings/${id}/cancel`, {
              method: "POST",
            });
            if (r.ok) continue;
          }
          // generic per-id cancel
          if (API) {
            const r2 = await apiFetch(`${API}/bookings/${id}/cancel`, {
              method: "PATCH",
            });
            if (r2.ok) continue;
          }
          // final fallback delete
          if (API) {
            const r3 = await apiFetch(`${API}/bookings/${id}`, {
              method: "DELETE",
            });
            if (r3.ok) continue;
          }
          console.error(`Failed to cancel booking id=${id}`);
        } catch (e) {
          console.error(`Failed to cancel booking ${id}:`, e);
        }
      }
    }

    // remove from frontend cache
    try {
      const prevRaw = localStorage.getItem("previousBookings") || "[]";
      const prev = Array.isArray(JSON.parse(prevRaw))
        ? JSON.parse(prevRaw)
        : [];
      const updated = prev.filter((g: any) => g.group_id !== group.group_id);
      localStorage.setItem("previousBookings", JSON.stringify(updated));
      setPreviousBookings(updated);
      window.dispatchEvent(new Event("previousBookingsUpdated"));
      window.dispatchEvent(new Event("roomsUpdated"));
    } catch (e) {
      console.warn("Failed to update previousBookings in localStorage", e);
    }

    // refresh rooms so freed slots become available
    try {
      await fetchRooms();
    } catch (e) {
      console.error("Failed to refresh rooms after cancel", e);
    }

    alert("Booking cancelled");
  };

  // helper to detect overlap in booking_ids arrays
  const arraysIntersect = (a: any[] = [], b: any[] = []) => {
    const set = new Set(a);
    return b.some((x) => set.has(x));
  };

  return (
    <div className="container mx-auto p-4">
      <div className="flex items-center mb-4">
        <h1 className="text-2xl font-bold">Room Booking</h1>
      </div>

      {error && <div className="mb-3 text-red-600">Error: {error}</div>}

      {/* FILTER: Days row at the top (horizontal) */}
      <div className="mb-4">
        <div className="text-sm font-semibold mb-2">Select Days (Filters):</div>
        <div className="flex gap-3">
          {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(
            (day) => (
              <label
                key={day}
                className="inline-flex items-center gap-2 px-3 py-2 border rounded cursor-pointer hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  className="accent-indigo-600"
                  checked={filterDays.includes(day)}
                  onChange={() => {
                    setFilterDays((prev) =>
                      prev.includes(day)
                        ? prev.filter((d) => d !== day)
                        : [...prev, day],
                    );
                  }}
                />
                <span>{day}</span>
              </label>
            ),
          )}
        </div>
      </div>

      {/* FILTER: Time selection (side by side) */}
      <div className="mb-4">
        <div className="text-sm font-semibold mb-2">Select Time (Filters):</div>
        <div className="flex gap-4">
          <label className="flex flex-col">
            <span className="mb-1 text-sm">Start Time:</span>
            <input
              type="time"
              value={filterTime.start}
              onChange={(e) =>
                setFilterTime((prev) => ({ ...prev, start: e.target.value }))
              }
              className="border rounded p-2"
            />
          </label>
          <label className="flex flex-col">
            <span className="mb-1 text-sm">End Time:</span>
            <input
              type="time"
              value={filterTime.end}
              onChange={(e) =>
                setFilterTime((prev) => ({ ...prev, end: e.target.value }))
              }
              className="border rounded p-2"
            />
          </label>
        </div>
      </div>

      {/* FILTER: Building Codes */}
      {allBuildings.length > 0 && (
        <div className="mb-4">
          <div className="text-sm font-semibold mb-2">
            Select Buildings (Filters):
          </div>
          <div className="flex flex-wrap gap-3">
            {allBuildings.map((building) => (
              <label
                key={building}
                className="inline-flex items-center gap-2 px-3 py-2 border rounded cursor-pointer hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  className="accent-indigo-600"
                  checked={filterBuildings.includes(building)}
                  onChange={() => {
                    setFilterBuildings((prev) =>
                      prev.includes(building)
                        ? prev.filter((b) => b !== building)
                        : [...prev, building],
                    );
                  }}
                />
                <span>{building}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* FILTER: Capacity */}
      <div className="mb-4">
        <div className="text-sm font-semibold mb-2">Capacity Filter:</div>
        <div className="flex gap-4">
          <label className="flex flex-col">
            <span className="mb-1 text-sm">Min Capacity:</span>
            <input
              type="number"
              min="0"
              value={minCapInput}
              onChange={(e) => setMinCapInput(e.target.value)}
              className="border rounded p-2 w-32"
            />
          </label>
          <label className="flex flex-col">
            <span className="mb-1 text-sm">Max Capacity:</span>
            <input
              type="number"
              min="0"
              value={maxCapInput}
              onChange={(e) => setMaxCapInput(e.target.value)}
              className="border rounded p-2 w-32"
            />
          </label>
        </div>
      </div>

      {/* Apply and Clear buttons under capacity filter */}
      <div className="mb-4 flex gap-3">
        <button
          type="button"
          onClick={applyFilters}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 hover:shadow-lg hover:scale-105 transform transition-all duration-150 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-300"
        >
          Apply Filters
        </button>
        <button
          onClick={clearFilters}
          className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
        >
          Clear
        </button>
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
                <td className="border border-gray-300 px-4 py-2">
                  {room.name}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {room.building}
                </td>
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

      {/* Confirmation Modal */}
      {showConfirmModal && selectedRoom && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">
              Confirm Room Reservation?
            </h2>
            <div className="mb-4 space-y-3">
              <div>
                <p>
                  <strong>Room:</strong> {selectedRoom.name}
                </p>
                <p>
                  <strong>Building:</strong> {selectedRoom.building}
                </p>
                <p>
                  <strong>Capacity:</strong> {selectedRoom.capacity}
                </p>
              </div>

              {/* ----- *** NEW: ATTENDEES INPUT *** ----- */}
              <div className="border-t pt-3">
                <label className="block mb-2 font-semibold">
                  Estimated Attendees:
                  <input
                    type="number"
                    value={bookingAttendees}
                    onChange={(e) => setBookingAttendees(e.target.value)}
                    min="1"
                    max={selectedRoom.capacity + 100} // Allow overbooking with warning
                    className="border rounded p-2 mt-1 w-full"
                    required
                  />
                </label>
              </div>
              <div className="border-t pt-3">
                <label className="block mb-2 font-semibold">
                  Select Date:
                  <input
                    type="date"
                    value={bookingDate}
                    min={toLocalDateStr(new Date())}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="border rounded p-2 mt-1 w-full"
                    required
                  />
                </label>
              </div>
              <div className="border-t pt-3">
                <h3 className="font-semibold mb-2">Select Days:</h3>
                {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(
                  (day) => (
                    <label key={day} className="inline-flex items-center">
                      <input
                        type="checkbox"
                        checked={bookingDays.includes(day)}
                        onChange={() => {
                          setBookingDays((prev) =>
                            prev.includes(day)
                              ? prev.filter((d) => d !== day)
                              : [...prev, day],
                          );
                        }}
                        className="mr-2"
                      />
                      {day}
                    </label>
                  ),
                )}
              </div>

              <div className="border-t pt-3">
                <h3 className="font-semibold mb-2">Select Time:</h3>
                <label className="block mb-2">
                  Start Time:
                  <input
                    type="time"
                    value={bookingTime.start}
                    onChange={(e) =>
                      setBookingTime((prev) => ({
                        ...prev,
                        start: e.target.value,
                      }))
                    }
                    className="border rounded p-2 mt-1"
                  />
                </label>
                <label className="block mb-2">
                  End Time:
                  <input
                    type="time"
                    value={bookingTime.end}
                    onChange={(e) =>
                      setBookingTime((prev) => ({
                        ...prev,
                        end: e.target.value,
                      }))
                    }
                    className="border rounded p-2 mt-1"
                  />
                </label>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setShowConfirmModal(false);
                  setSelectedRoom(null);
                }}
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
