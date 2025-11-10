"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import RoleGuard from "@/app/components/RoleGuard";
import { apiFetch } from "@/app/lib/api";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

// Type for a single audit log entry
type AuditLog = {
  id: string;
  actorId: string | null;
  action: string;
  target: string | null;
  metadata: any;
  ipAddress: string | null;
  createdAt: string;
  actor: {
    username: string;
    role: string;
  } | null;
};

// ----- 1. HELPER FUNCTION FOR "WHAT (ACTION)" COLUMN -----
const formatAction = (action: string) => {
  switch (action) {
    case "BOOKING_CREATED_STAFF":
      return "Created";
    case "BOOKING_DELETED_STAFF":
      return "Deleted";
    case "BOOKING_CANCELLED_STAFF":
      return "Cancelled";
    case "BOOKING_BULK_DELETE_STAFF":
      return "Deleted (Bulk)";
    case "CONFIG_UPDATED":
      return "Config Updated";
    case "USER_BLOCKED":
      return "User Blocked";
    case "BOOKING_STATUS_UPDATED":
      return "Booking Status";
    default:
      return action;
  }
};

// ----- 2. HELPER FUNCTION FOR "DETAILS" COLUMN -----
const formatDetails = (log: AuditLog) => {
  const { metadata, action } = log;

  // Default view (for CONFIG_UPDATED, etc.)
  const defaultView = (
    <pre className="whitespace-pre-wrap break-words font-mono text-xs bg-gray-50 p-2 rounded">
      {JSON.stringify(metadata, null, 2)}
    </pre>
  );

  if (!metadata) return defaultView;

  try {
    switch (action) {
      case "BOOKING_CREATED_STAFF":
        // Metadata for this is the raw payload
        return (
          <div className="text-xs font-mono">
            <div>
              <strong>Room ID:</strong> {metadata.room_id}
            </div>
            <div>
              <strong>Days:</strong>{" "}
              {Array.isArray(metadata.days)
                ? metadata.days.join(", ")
                : metadata.days}
            </div>
            <div>
              <strong>Time:</strong> {metadata.start_time} - {metadata.end_time}
            </div>
            <div>
              <strong>For User:</strong> {metadata.user_id}
            </div>
          </div>
        );

      case "BOOKING_DELETED_STAFF":
      case "BOOKING_CANCELLED_STAFF":
        // These logs store the full booking object
        const booking = metadata.deletedBooking || metadata.updatedBooking;
        if (!booking) return defaultView;
        return (
          <div className="text-xs font-mono">
            <div>
              <strong>Room ID:</strong> {booking.room_id}
            </div>
            <div>
              <strong>Date:</strong> {booking.booking_date}
            </div>
            <div>
              <strong>Time:</strong> {booking.start_time} - {booking.end_time}
            </div>
            <div>
              <strong>User:</strong> {booking.user_id}
            </div>
          </div>
        );

      case "BOOKING_BULK_DELETE_STAFF":
        return (
          <div className="text-xs font-mono">
            <div>
              <strong>Cancelled IDs:</strong>{" "}
              {metadata.bookingIds?.join(", ") || "N/A"}
            </div>
          </div>
        );

      default:
        return defaultView;
    }
  } catch (e) {
    console.error("Failed to parse metadata", e, metadata);
    return defaultView; // Fallback
  }
};

export default function AdminAuditPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const loadLogs = async () => {
    setLoading(true);
    setError("");
    try {
      // You can add query params here later for filtering
      const res = await apiFetch(`${API}/admin/audit?take=100`); // Get latest 100
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setLogs(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("Failed to load audit logs:", err);
      setError(err.message || "Failed to load logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <main className="p-6 max-w-7xl mx-auto">
        {/* Header with Navigation */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Audit Logs
            </h1>
            <p className="text-gray-600">
              Review key operations performed in the system.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => router.push("/admin/dashboard")}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Back to Dashboard
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 bg-red-50 border-l-4 border-red-500 rounded p-4 flex items-start gap-3">
            <svg
              className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <p className="font-semibold text-red-800">Error</p>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* Audit Log List */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg
                className="w-6 h-6 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <h2 className="text-xl font-semibold">Log Entries</h2>
            </div>
            <button
              onClick={loadLogs}
              disabled={loading}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 disabled:opacity-50"
            >
              <svg
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {loading &&
            logs.length === 0 && ( // Show loading spinner only on initial load
              <div className="p-12 flex flex-col items-center justify-center gap-3 text-gray-600">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                <span>Loading audit logs...</span>
              </div>
            )}

          {!loading && logs.length === 0 && (
            <div className="p-12 text-center">
              <svg
                className="w-16 h-16 text-gray-300 mx-auto mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                />
              </svg>
              <p className="text-gray-500 text-lg mb-2">No audit logs found</p>
              <p className="text-gray-400 text-sm">
                No actions appear to have been logged yet.
              </p>
            </div>
          )}

          {logs.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      When
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Who (Actor)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      What (Action)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Target
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className="text-sm text-gray-600"
                          title={log.createdAt}
                        >
                          {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </td>

                      {/* ----- MODIFIED "WHO" COLUMN ----- */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {log.actor ? (
                          <div>
                            <span className="text-sm font-medium text-gray-900">
                              {log.actor.role}
                            </span>
                            <span className="text-xs text-gray-500 block font-mono">
                              {log.actorId}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">
                            System/Unknown
                          </span>
                        )}
                      </td>

                      {/* ----- MODIFIED "WHAT" COLUMN ----- */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-mono text-sm font-semibold text-gray-900 bg-gray-100 px-2 py-1 rounded">
                          {formatAction(log.action)}
                        </span>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-mono">
                        {log.target}
                      </td>

                      {/* ----- MODIFIED "DETAILS" COLUMN ----- */}
                      <td className="px-6 py-4">{formatDetails(log)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </RoleGuard>
  );
}
