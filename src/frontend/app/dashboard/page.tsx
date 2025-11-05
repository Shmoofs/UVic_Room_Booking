"use client";

import { useEffect, useState, Fragment } from "react";
import { apiFetch } from "@/app/lib/api";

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
const pad2 = (n: number) => String(n).padStart(2, "0");
const toHHMM = (t: string) => {
  const [h = "00", m = "00"] = (t || "").split(":");
  return `${pad2(Number(h))}:${pad2(Number(m))}`;
};
const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const dayNameFromDateStr = (dateStr: string) => {
  const d = new Date(`${dateStr}T00:00:00`);
  return DAY_NAMES[d.getDay()];
};

// --- CALENDAR COMPONENT (Unchanged) ---
const CALENDAR_HOURS = Array.from({ length: 24 }, (_, i) => i);
const COLOR_CLASSES = [
  "bg-blue-100 border-blue-300 text-blue-800",
  "bg-green-100 border-green-300 text-green-800",
  "bg-yellow-100 border-yellow-300 text-yellow-800",
  "bg-purple-100 border-purple-300 text-purple-800",
  "bg-pink-100 border-pink-300 text-pink-800",
  "bg-indigo-100 border-indigo-300 text-indigo-800",
  "bg-teal-100 border-teal-300 text-teal-800",
];
const simpleHash = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
};
const formatHour = (hour: number) => {
  if (hour === 0) return "12:00 AM";
  if (hour === 12) return "12:00 PM";
  if (hour < 12) return `${hour}:00 AM`;
  return `${hour - 12}:00 PM`;
};

function BookingCalendar({ groups }: { groups: BookingGroup[] }) {
  // ... (This component's code is unchanged from the previous step)
  return (
    <div className="border border-gray-300 shadow-sm rounded-lg overflow-auto max-h-[75vh] relative">
      <div className="grid grid-cols-[minmax(6rem,auto)_repeat(7,minmax(10rem,1fr))]">
        <div className="p-2 text-xs font-semibold text-gray-600 border-b border-r border-gray-300 bg-gray-100/95 backdrop-blur-sm text-right sticky top-0 left-0 z-20">
          Time
        </div>
        {DAY_NAMES.map((day) => (
          <div
            key={day}
            className="p-2 text-sm font-semibold text-gray-700 text-center border-b border-r border-gray-300 bg-gray-100/95 backdrop-blur-sm sticky top-0 z-10 last:border-r-0"
          >
            {day}
          </div>
        ))}
        {CALENDAR_HOURS.map((hour) => (
          <Fragment key={hour}>
            <div className="p-2 text-xs text-gray-500 text-right border-b border-r border-gray-300 h-20 sticky left-0 z-10 bg-gray-50/95 backdrop-blur-sm">
              {formatHour(hour)}
            </div>
            {DAY_NAMES.map((day) => (
              <div
                key={day}
                className="relative border-b border-r border-gray-300 last:border-r-0 min-h-[5rem]"
              >
                {groups
                  .filter(
                    (g) =>
                      g.days?.includes(day) &&
                      parseInt(g.start_time.split(":")[0]) === hour,
                  )
                  .map((g, index) => {
                    const startMin = parseInt(
                      g.start_time.split(":")[1] || "0",
                    );
                    const endHour = parseInt(g.end_time.split(":")[0]);
                    const endMin = parseInt(g.end_time.split(":")[1] || "0");
                    const startTotalMin = hour * 60 + startMin;
                    const endTotalMin = endHour * 60 + endMin;
                    const durationInMin = endTotalMin - startTotalMin;
                    if (durationInMin <= 0) return null;
                    const topPercent = (startMin / 60) * 100;
                    const heightPercent = (durationInMin / 60) * 100;
                    const colorClass =
                      COLOR_CLASSES[
                        simpleHash(g.group_id) % COLOR_CLASSES.length
                      ];
                    return (
                      <div
                        key={g.group_id}
                        className={`absolute z-10 p-1 rounded border text-[10px] leading-tight overflow-hidden ${colorClass}`}
                        style={{
                          top: `${topPercent}%`,
                          height: `${heightPercent}%`,
                          left: `${index * 10}%`,
                          right: "0.125rem",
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

// --- NEW CANCELLATION REASONS ---
const CANCELLATION_REASONS = [
  "Time conflict",
  "No longer needed",
  "Booked in error",
  "Meeting cancelled",
  "Other",
];

// --- MAIN DASHBOARD PAGE (Modified) ---
export default function DashboardPage() {
  const [groups, setGroups] = useState<BookingGroup[]>([]);

  // --- NEW STATE for Modal ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState("");
  const [bookingToCancel, setBookingToCancel] = useState<BookingGroup | null>(
    null,
  );

  const loadGroups = () => {
    // ... (Your existing loadGroups logic is unchanged)
    const raw = JSON.parse(localStorage.getItem("previousBookings") || "[]");
    const normalized: BookingGroup[] = raw.map((item: any): BookingGroup => {
      if (Array.isArray(item?.dates) || Array.isArray(item?.days)) {
        return item as BookingGroup;
      }
      const legacy = item as LegacyBooking;
      return {
        group_id: String(
          legacy.booking_id ??
            `${legacy.room_id}-${legacy.booking_date}-${legacy.start_time}`,
        ),
        room_id: legacy.room_id,
        room: legacy.room,
        dates: [legacy.booking_date],
        days: [dayNameFromDateStr(legacy.booking_date)],
        start_time: toHHMM(legacy.start_time),
        end_time: toHHMM(legacy.end_time),
        booking_ids: [legacy.booking_id],
        status: "PENDING",
      };
    });
    setGroups(normalized);
  };

  useEffect(() => {
    // ... (Your existing useEffect logic is unchanged)
    loadGroups();
    const handler = () => loadGroups();
    window.addEventListener("previousBookingsUpdated", handler);
    return () => window.removeEventListener("previousBookingsUpdated", handler);
  }, []);

  // --- NEW Modal Control Functions ---
  const openCancelModal = (g: BookingGroup) => {
    setBookingToCancel(g);
    setSelectedReason(""); // Reset reason
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setBookingToCancel(null);
    setSelectedReason("");
  };

  // --- MODIFIED Cancel Function ---
  // This function is now called by the modal's "Confirm" button
  const handleConfirmCancel = async () => {
    // Get the booking and reason from state
    if (!bookingToCancel || !selectedReason) {
      alert("Please select a reason for cancellation.");
      return;
    }

    if (!bookingToCancel.booking_ids || !bookingToCancel.booking_ids.length) {
      alert("No booking ids to cancel");
      closeModal(); // Close modal even if error
      return;
    }

    const API = process.env.NEXT_PUBLIC_API_URL ?? "";
    let sessionUser: any = null;
    try {
      const raw =
        typeof window !== "undefined"
          ? localStorage.getItem("sessionUser")
          : null;
      if (raw) sessionUser = JSON.parse(raw);
    } catch {}
    const role = sessionUser?.role ?? null;

    const prefixes = ["/staff", "/registrar", ""];
    let bulkSucceeded = false;
    for (const prefix of prefixes) {
      const url = `${API}${prefix ? prefix : ""}/bookings/cancel`;
      try {
        // --- ADD REASON TO BODY ---
        const body =
          prefix === "/staff"
            ? {
                bookingIds: bookingToCancel.booking_ids,
                reason: selectedReason,
              }
            : { ids: bookingToCancel.booking_ids, reason: selectedReason };

        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          bulkSucceeded = true;
          break;
        }
        const txt = await res.text().catch(() => "");
        console.warn("Bulk cancel attempt failed", url, res.status, txt);
        if (res.status === 404) continue;
        break;
      } catch (e) {
        console.warn("Bulk cancel request error", url, e);
      }
    }

    const failedIds: Array<number | string> = [];
    if (!bulkSucceeded) {
      for (const id of bookingToCancel.booking_ids) {
        let ok = false;
        const perIdAttempts = [];
        if (role === "STAFF")
          perIdAttempts.push(`${API}/staff/bookings/${id}/cancel`);
        perIdAttempts.push(`${API}/bookings/${id}/cancel`);
        perIdAttempts.push(`${API}/bookings/${id}`);

        for (const u of perIdAttempts) {
          try {
            const method = u.endsWith("/cancel")
              ? "POST"
              : u.endsWith(String(id))
                ? "DELETE"
                : "POST";
            // --- Note: Per-id fallback might not support 'reason'.
            // This example only adds 'reason' to the bulk POST request.
            const res = await fetch(u, { method });
            if (res.ok) {
              ok = true;
              break;
            }
            const txt = await res.text().catch(() => "");
            console.debug("Per-id attempt failed", u, method, res.status, txt);
            if (res.status === 404) continue;
          } catch (e) {
            console.debug("Per-id request error", u, e);
          }
        }
        if (!ok) failedIds.push(id);
      }
    }

    if (failedIds.length) {
      console.error("Failed to cancel booking ids:", failedIds);
      alert(
        `Failed to cancel bookings: ${failedIds.join(", ")}. Check server logs / network tab for details.`,
      );
      closeModal(); // Close modal on failure
      return;
    }

    try {
      const next = groups.filter((x) => x.group_id !== g.group_id);
      setGroups(next);
      localStorage.setItem("previousBookings", JSON.stringify(next));
      window.dispatchEvent(new Event("previousBookingsUpdated"));
      window.dispatchEvent(new Event("roomsUpdated"));
      alert("Booking cancelled");
      closeModal(); // Close modal on success
    } catch (e) {
      console.warn("Failed to update previousBookings in localStorage", e);
      closeModal(); // Close modal even if storage fails
    }
  };

  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-4">Your Bookings</h1>

      {/* --- BOOKINGS TABLE (Button onClick is updated) --- */}
      <div className="overflow-x-auto rounded border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          {/* ... thead ... (unchanged) */}
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">
                Room
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">
                Day(s) of Week
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">
                Time
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {/* ... (empty state unchanged) ... */}
            {groups.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-6 text-center text-sm text-gray-500"
                >
                  No bookings yet.
                </td>
              </tr>
            )}
            {groups.map((g) => (
              <tr key={g.group_id}>
                {/* ... (other tds unchanged) ... */}
                <td className="px-4 py-2 text-sm text-gray-900">
                  <div className="font-medium">
                    {g.room?.name || `Room ${g.room_id}`}
                  </div>
                  <div className="text-gray-500">{g.room?.building}</div>
                </td>
                <td className="px-4 py-2 text-sm text-gray-900">
                  {Array.isArray(g.days) && g.days.length
                    ? g.days.join(", ")
                    : Array.isArray(g.dates)
                      ? Array.from(
                          new Set(g.dates.map(dayNameFromDateStr)),
                        ).join(", ")
                      : "-"}
                </td>
                <td className="px-4 py-2 text-sm text-gray-900">
                  {toHHMM(g.start_time)}–{toHHMM(g.end_time)}
                </td>
                <td className="px-4 py-2 text-sm">
                  {/* --- UPDATED BUTTON --- */}
                  <button
                    onClick={() => openCancelModal(g)}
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

      {/* --- CALENDAR VIEW (Unchanged) --- */}
      <h2 className="text-xl font-bold mt-8 mb-4">Weekly Calendar View</h2>
      <BookingCalendar groups={groups} />

      {/* --- NEW CANCELLATION MODAL --- */}
      {isModalOpen && bookingToCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          aria-modal="true"
          role="dialog"
        >
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-medium leading-6 text-gray-900">
              Cancel Booking
            </h3>
            <div className="mt-2">
              <p className="text-sm text-gray-500">
                Are you sure you want to cancel the booking for{" "}
                <strong className="text-gray-700">
                  {bookingToCancel.room.name}
                </strong>{" "}
                on{" "}
                <strong className="text-gray-700">
                  {bookingToCancel.days?.join(", ")}
                </strong>{" "}
                at{" "}
                <strong className="text-gray-700">
                  {toHHMM(bookingToCancel.start_time)}
                </strong>
                ?
              </p>
            </div>

            {/* Reason List */}
            <fieldset className="mt-4">
              <legend className="text-sm font-medium text-gray-900">
                Please select a reason
              </legend>
              <div className="mt-2 space-y-2">
                {CANCELLATION_REASONS.map((reason) => (
                  <label key={reason} className="flex items-center">
                    <input
                      type="radio"
                      name="cancel-reason"
                      value={reason}
                      checked={selectedReason === reason}
                      onChange={(e) => setSelectedReason(e.target.value)}
                      className="h-4 w-4 text-red-600 border-gray-300 focus:ring-red-500"
                    />
                    <span className="ml-3 text-sm text-gray-700">{reason}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Modal Buttons */}
            <div className="mt-6 flex justify-end space-x-3">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={!selectedReason}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md shadow-sm hover:bg-red-700 disabled:bg-red-300 disabled:cursor-not-allowed"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
