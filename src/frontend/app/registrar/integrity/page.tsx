"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import RoleGuard from "@/app/components/RoleGuard";
import { apiFetch } from "@/app/lib/api";
import {
  ArrowLeftIcon,
  CheckIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

// Helper to get today's date in YYYY-MM-DD
const getToday = () => new Date().toISOString().split("T")[0];

type ProposedMove = {
  bookingId: number;
  fromRoomId: number;
  toRoomId: number;
  reason: string;
};

type AnalysisResult = {
  dryRun: boolean;
  proposedMoves: ProposedMove[];
  total: number;
  applied?: number;
  moves?: ProposedMove[];
};

export default function ScheduleIntegrityPage() {
  const router = useRouter();
  const [dates, setDates] = useState({ start: getToday(), end: getToday() });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleRunAnalysis = async (apply = false) => {
    setLoading(true);
    setError("");
    setResult(null);

    if (dates.start > dates.end) {
      setError("Start date must be before or the same as the end date.");
      setLoading(false);
      return;
    }

    try {
      const payload = {
        start: dates.start,
        end: dates.end,
        apply: apply, // Send 'apply: true' if applying
      };

      const res = await apiFetch(`${API}/registrar/schedule/integrity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error((await res.text()) || "Failed to run analysis");
      }

      const data: AnalysisResult = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <RoleGuard allowedRoles={["REGISTRAR", "STAFF"]}>
      <main className="p-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Schedule Integrity
            </h1>
            <p className="text-gray-600">
              Analyze and optimize room utilization.
            </p>
          </div>
          <button
            onClick={() => router.push("/registrar/dashboard")}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            <ArrowLeftIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Date Range Form */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Run Analysis</h2>
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <label className="flex-1">
              <span className="block text-sm font-medium text-gray-700">
                Start Date
              </span>
              <input
                type="date"
                value={dates.start}
                onChange={(e) =>
                  setDates((p) => ({ ...p, start: e.target.value }))
                }
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
              />
            </label>
            <label className="flex-1">
              <span className="block text-sm font-medium text-gray-700">
                End Date
              </span>
              <input
                type="date"
                value={dates.end}
                onChange={(e) =>
                  setDates((p) => ({ ...p, end: e.target.value }))
                }
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
              />
            </label>
          </div>
          <button
            onClick={() => handleRunAnalysis(false)} // false = Dry Run
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
          >
            {loading ? "Analyzing..." : "Run Analysis (Dry Run)"}
          </button>
          {error && <div className="mt-4 text-red-600">Error: {error}</div>}
        </div>

        {/* Results */}
        {result && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Analysis Results</h2>

            {/* Summary Message */}
            {result.dryRun && (
              <div className="mb-4 p-4 bg-blue-50 border-l-4 border-blue-500">
                <p className="font-semibold text-blue-800">Dry Run Complete</p>
                <p className="text-sm text-blue-700">
                  Found <span className="font-bold">{result.total}</span>{" "}
                  potential optimizations. No changes have been made.
                </p>
              </div>
            )}
            {!result.dryRun && (
              <div className="mb-4 p-4 bg-green-50 border-l-4 border-green-500">
                <p className="font-semibold text-green-800">Changes Applied</p>
                <p className="text-sm text-green-700">
                  Successfully applied{" "}
                  <span className="font-bold">{result.applied ?? 0}</span>{" "}
                  optimizations.
                </p>
              </div>
            )}

            {/* List of Moves */}
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {(result.proposedMoves || result.moves || []).length === 0 ? (
                <p className="text-gray-500">
                  No optimizations found for this period.
                </p>
              ) : (
                (result.proposedMoves || result.moves).map((move, i) => (
                  <div key={i} className="p-3 border rounded-md bg-gray-50">
                    <p className="text-sm font-mono text-gray-800">
                      {move.reason}
                    </p>
                    <p className="text-xs font-mono text-gray-600">
                      (Booking {move.bookingId}: Room {move.fromRoomId} &rarr;
                      Room {move.toRoomId})
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Apply Button (only shows after a dry run) */}
            {result.dryRun && result.total > 0 && (
              <div className="mt-6 pt-4 border-t">
                <div className="flex items-start gap-3">
                  <ExclamationTriangleIcon className="w-5 h-5 text-yellow-500 flex-shrink-0" />
                  <p className="text-sm text-gray-700">
                    Applying changes will move bookings and notify users. This
                    action will be audited.
                  </p>
                </div>
                <button
                  onClick={() => handleRunAnalysis(true)} // true = Apply
                  disabled={loading}
                  className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 flex items-center gap-2"
                >
                  <CheckIcon className="w-5 h-5" />
                  {loading ? "Applying..." : "Apply Optimizations"}
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </RoleGuard>
  );
}
