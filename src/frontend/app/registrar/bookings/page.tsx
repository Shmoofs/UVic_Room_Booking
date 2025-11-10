"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import RoleGuard from "@/app/components/RoleGuard";
import { apiFetch } from "@/app/lib/api";
import { ArrowLeftIcon, CheckCircleIcon } from "@heroicons/react/24/outline";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

// 1. UPDATED THE BOOKING TYPE
type Booking = {
  booking_id: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: string;
  attendees: number; // <-- ADDED
  user: {
    username: string;
    email: string;
  };
  room: {
    name: string;
    capacity: number; // <-- ADDED
  };
};

export default function ManageBookingsPage() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [filter, setFilter] = useState<string>(""); // Default to "All"

  const loadBookings = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filter) params.set("status", filter);
      params.set("per", "100"); // Load 100

      const res = await apiFetch(
        `${API}/registrar/bookings?${params.toString()}`,
      );
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setBookings(data.data || []);
    } catch (err: any) {
      setError(err.message || "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [filter]); // Reload when filter changes

  const handleUpdateStatus = async (
    bookingId: number,
    status: "APPROVED" | "CANCELLED",
    reason?: string,
  ) => {
    if (status === "CANCELLED" && !reason) {
      const promptResult = prompt(
        "Please provide a reason for rejection (for audit log):",
      );
      if (promptResult === null) return; // User clicked 'Cancel' on the prompt
      if (!promptResult) {
        alert("A reason is required to reject a booking.");
        return;
      }
      reason = promptResult;
    }

    try {
      const res = await apiFetch(
        `${API}/registrar/bookings/${bookingId}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, reason }),
        },
      );
      if (!res.ok) throw new Error(await res.text());
      // Refresh the list
      loadBookings();
    } catch (err: any) {
      alert(`Failed to update status: ${err.message}`);
    }
  };

  return (
    <RoleGuard allowedRoles={["REGISTRAR", "STAFF"]}>
      <main className="p-6 max-w-7xl mx-auto">
        {" "}
        {/* Made page wider */}
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Manage Bookings
            </h1>
            <p className="text-gray-600">
              Inspect, approve, or deny all system bookings.
            </p>
          </div>
          <button
            onClick={() => router.push("/registrar/dashboard")}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            <ArrowLeftIcon className="w-4 h-4" />
          </button>
        </div>
        {/* Filter controls */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700">
            Filter by status:
          </label>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="mt-1 block w-full max-w-xs rounded-md border-gray-300 shadow-sm"
          >
            <option value="">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="BLOCKED">Blocked</option>
          </select>
        </div>
        {error && <div className="mb-4 text-red-600">Error: {error}</div>}
        {/* Bookings Table */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {loading && (
            <div className="p-12 text-center text-gray-500">
              Loading bookings...
            </div>
          )}
          {!loading && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                {/* 2. UPDATED THE TABLE HEADERS */}
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Room
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Est. Students (Capacity)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {bookings.map((b) => (
                    <tr key={b.booking_id}>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {b.user?.username || "N/A"}
                        </div>
                        <div className="text-sm text-gray-500">
                          {b.user?.email || "N/A"}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {b.room?.name || "N/A"}
                        </div>
                      </td>

                      {/* 3. ADDED THE NEW COLUMN DATA */}
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {b.attendees}
                        </div>
                        <div className="text-sm text-gray-500">
                          (Capacity: {b.room?.capacity || "N/A"})
                        </div>
                        {/* Add a visual warning for low utilization */}
                        {b.room?.capacity &&
                          b.attendees < b.room.capacity / 2 && (
                            <span className="text-xs font-bold text-yellow-600">
                              Low Utilization
                            </span>
                          )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {b.booking_date}
                        </div>
                        <div className="text-sm text-gray-500">
                          {b.start_time} - {b.end_time}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-1 inline-flex text-xs font-semibold rounded-full ${
                            b.status === "APPROVED" || b.status === "CONFIRMED"
                              ? "bg-green-100 text-green-800"
                              : b.status === "PENDING"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-800"
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>

                      {/* 4. UPDATED THE ACTIONS COLUMN */}
                      <td className="px-6 py-4 text-sm font-medium">
                        <div className="flex items-center space-x-3">
                          {/* Show Approve/Reject for PENDING */}
                          {b.status === "PENDING" && (
                            <>
                              <button
                                onClick={() =>
                                  handleUpdateStatus(b.booking_id, "APPROVED")
                                }
                                className="text-green-600 hover:text-green-900"
                                title="Approve"
                              >
                                <CheckCircleIcon className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() =>
                                  handleUpdateStatus(b.booking_id, "CANCELLED")
                                }
                                className="text-red-600 hover:text-red-900 font-medium"
                                title="Reject Booking"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {/* Show only Reject for already CONFIRMED or APPROVED bookings */}
                          {(b.status === "APPROVED" ||
                            b.status === "CONFIRMED") && (
                            <button
                              onClick={() =>
                                handleUpdateStatus(b.booking_id, "CANCELLED")
                              }
                              className="text-red-600 hover:text-red-900 font-medium"
                              title="Reject / Cancel Booking"
                            >
                              Reject
                            </button>
                          )}

                          {/* No actions for CANCELLED or BLOCKED */}
                          {(b.status === "CANCELLED" ||
                            b.status === "BLOCKED") && (
                            <span className="text-xs text-gray-400">
                              No actions
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {bookings.length === 0 && (
                <p className="p-6 text-center text-gray-500">
                  No bookings found with status "{filter}".
                </p>
              )}
            </div>
          )}
        </div>
      </main>
    </RoleGuard>
  );
}
