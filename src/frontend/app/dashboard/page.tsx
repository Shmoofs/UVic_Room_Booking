"use client";

import { useEffect, useState } from "react";
import { Calendar, dateFnsLocalizer, Views } from "react-big-calendar";
import { format } from "date-fns/format";
import { parse } from "date-fns/parse";
import { startOfWeek } from "date-fns/startOfWeek";
import { getDay } from "date-fns/getDay";
import { enUS } from "date-fns/locale/en-US";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { apiFetch } from "@/app/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

const locales = { "en-US": enUS };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 0 }), // Sunday
  getDay,
  locales,
});

// --- TYPE DEFINITIONS ---
type Booking = {
  booking_id: number | string;
  room_id: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  status?: string;
  room: { name: string; building: string; capacity: number };
};

// --- MAIN DASHBOARD PAGE ---
export default function DashboardPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState("");
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [calendarView, setCalendarView] = useState<"week" | "month">("week");

  // Get user id from session/localStorage (adapt as needed)
  let userId: string | null = null;
  if (typeof window !== "undefined") {
    try {
      userId =
        JSON.parse(localStorage.getItem("sessionUser") || "{}")?.userId ||
        JSON.parse(localStorage.getItem("sessionUser") || "{}")?.id ||
        null;
    } catch {}
  }

  // --- FETCH bookings from API ---
  useEffect(() => {
    if (!userId) return;
    async function fetchBookings() {
      try {
        const res = await apiFetch(`${API_BASE}/staff/bookings/user/${userId}`);
        const json = await res.json();
        if (res.ok) setBookings(json.data || []);
        else setBookings([]);
      } catch (e) {
        setBookings([]);
        console.error("Failed to fetch bookings:", e);
      }
    }
    fetchBookings();
  }, [userId]);

  // --- Modal Functions (unchanged) ---
  const openCancelModal = (b: Booking) => {
    setBookingToCancel(b);
    setSelectedReason("");
    setIsModalOpen(true);
  };
  const closeModal = () => {
    setIsModalOpen(false);
    setBookingToCancel(null);
    setSelectedReason("");
  };

  // --- Handle Cancel ---
  const handleConfirmCancel = async () => {
    if (!bookingToCancel || !selectedReason) {
      alert("Please select a reason for cancellation.");
      return;
    }
    let ok = false;
    try {
      const res = await apiFetch(
        `${API_BASE}/staff/bookings/${bookingToCancel.booking_id}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: selectedReason }),
        },
      );
      ok = res.ok;
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      alert("Failed to cancel booking. Try again!");
      closeModal();
      return;
    }
    setBookings((prev) =>
      prev.filter((b) => b.booking_id !== bookingToCancel.booking_id),
    );
    alert("Booking cancelled");
    closeModal();
  };

  // --- Prepare events for react-big-calendar ---
  const calendarEvents = bookings.map((b) => {
    // Example: booking_date: "2024-07-05", start_time: "14:30", end_time: "15:30"
    const start = new Date(`${b.booking_date}T${b.start_time}:00`);
    const end = new Date(`${b.booking_date}T${b.end_time}:00`);
    return {
      id: b.booking_id,
      title: b.room?.name
        ? `${b.room.name} (${b.room.building})`
        : `Room ${b.room_id}`,
      start,
      end,
      resource: b,
    };
  });

  // --- Calendar Toolbar / View Switch ---
  // function CalendarViewSwitch({
  //   view,
  //   onChange,
  // }: {
  //   view: string;
  //   onChange: (view: "week" | "month") => void;
  // }) {
  //   return (
  //     <div className="mb-2 flex gap-2">
  //       <button
  //         type="button"
  //         className={`px-3 py-1 rounded ${view === "week" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
  //         onClick={() => onChange("week")}
  //       >
  //         Week view
  //       </button>
  //       <button
  //         type="button"
  //         className={`px-3 py-1 rounded ${view === "month" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
  //         onClick={() => onChange("month")}
  //       >
  //         Month view
  //       </button>
  //     </div>
  //   );
  // }
  const [calendarDate, setCalendarDate] = useState<Date>(new Date());

  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-4">Your Bookings</h1>

      {/* Responsive grid: This changes how the Calendar and the booking table look depending on browser width */}
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* --- CALENDAR VIEW: React Big Calendar --- */}
        <div className="lg:w-2/3">
          <div className="bg-white rounded border border-gray-200 p-2 h-[400px] sm:h-[500px] lg:h-[700px]">
            <Calendar
              localizer={localizer}
              events={calendarEvents}
              startAccessor="start"
              endAccessor="end"
              views={["week", "month"]}
              view={calendarView}
              onView={(view) => setCalendarView(view as any)}
              defaultView="week"
              date={calendarDate}
              onNavigate={(date) => setCalendarDate(date)}
              style={{ height: "100%" }}
              eventPropGetter={(event) => ({
                className: "bg-blue-100 border-blue-300 text-blue-900",
                style: { borderLeft: "4px solid #1e40af", fontWeight: 500 },
              })}
            />
          </div>
        </div>

        {/* --- BOOKINGS TABLE --- */}
        <div className="lg:w-1/3">
          <div className="overflow-x-auto rounded border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">
                    Room
                  </th>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">
                    Date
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
                {bookings.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-6 text-center text-sm text-gray-500"
                    >
                      No bookings yet.
                    </td>
                  </tr>
                )}
                {bookings.map((b) => (
                  <tr key={b.booking_id}>
                    <td className="px-4 py-2 text-sm text-gray-900">
                      <div className="font-medium">
                        {b.room?.name || `Room ${b.room_id}`}
                      </div>
                      <div className="text-gray-500">{b.room?.building}</div>
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-900">
                      {b.booking_date}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-900">
                      {b.start_time}–{b.end_time}
                    </td>
                    <td className="px-4 py-2 text-sm">
                      <button
                        onClick={() => openCancelModal(b)}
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
        </div>
      </div>

      {/* --- CANCELLATION MODAL --- */}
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
                  {bookingToCancel.booking_date}
                </strong>{" "}
                at{" "}
                <strong className="text-gray-700">
                  {bookingToCancel.start_time}
                </strong>
                ?
              </p>
            </div>
            <fieldset className="mt-4">
              <legend className="text-sm font-medium text-gray-900">
                Please select a reason
              </legend>
              <div className="mt-2 space-y-2">
                {[
                  "Time conflict",
                  "No longer needed",
                  "Booked in error",
                  "Meeting cancelled",
                  "Other",
                ].map((r) => (
                  <label key={r} className="flex items-center">
                    <input
                      type="radio"
                      name="cancel-reason"
                      value={r}
                      checked={selectedReason === r}
                      onChange={(e) => setSelectedReason(e.target.value)}
                      className="h-4 w-4 text-red-600 border-gray-300 focus:ring-red-500"
                    />
                    <span className="ml-3 text-sm text-gray-700">{r}</span>
                  </label>
                ))}
              </div>
            </fieldset>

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
