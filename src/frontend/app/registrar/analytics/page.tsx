"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import RoleGuard from "@/app/components/RoleGuard";
import { apiFetch } from "@/app/lib/api";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";

// Register the components Chart.js needs
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
);

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

// Types for your API data
type TopRoom = {
  room_id: number;
  name: string;
  building: string;
  count: number;
};

type DailyBooking = {
  date: string;
  totalBookings: number;
};

// --- Chart Options (for styling) ---
const chartOptions = {
  responsive: true,
  plugins: {
    legend: {
      position: "top" as const,
    },
  },
};

export default function AnalyticsPage() {
  const router = useRouter();
  const [topRooms, setTopRooms] = useState<TopRoom[]>([]);
  const [dailyBookings, setDailyBookings] = useState<DailyBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const loadAnalytics = async () => {
    setLoading(true);
    setError("");
    try {
      // Fetch both endpoints at the same time
      const [topRoomsRes, dailyBookingsRes] = await Promise.all([
        apiFetch(`${API}/registrar/analytics/top-rooms`),
        apiFetch(`${API}/registrar/analytics/daily-bookings`),
      ]);

      if (!topRoomsRes.ok) throw new Error("Failed to load top rooms");
      if (!dailyBookingsRes.ok)
        throw new Error("Failed to load daily bookings");

      const topRoomsData = await topRoomsRes.json();
      const dailyBookingsData = await dailyBookingsRes.json();

      setTopRooms(topRoomsData.data || []);
      setDailyBookings(dailyBookingsData.data || []);
    } catch (err: any) {
      setError(err.message || "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  // --- Format data for the charts ---
  const topRoomsChartData = {
    labels: topRooms.map((room) => room.name),
    datasets: [
      {
        label: "Total Bookings",
        data: topRooms.map((room) => room.count),
        backgroundColor: "rgba(59, 130, 246, 0.5)",
        borderColor: "rgba(59, 130, 246, 1)",
        borderWidth: 1,
      },
    ],
  };

  const dailyBookingsChartData = {
    labels: dailyBookings.map((b) => b.date),
    datasets: [
      {
        label: "Bookings per Day",
        data: dailyBookings.map((b) => b.totalBookings),
        fill: false,
        borderColor: "rgb(75, 192, 192)",
        tension: 0.1,
      },
    ],
  };

  return (
    <RoleGuard allowedRoles={["REGISTRAR", "STAFF"]}>
      <main className="p-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics</h1>
            <p className="text-gray-600">
              View booking and room usage statistics.
            </p>
          </div>
          <button
            onClick={() => router.push("/registrar/dashboard")}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            <ArrowLeftIcon className="w-4 h-4" />
          </button>
        </div>

        {error && <div className="mb-4 text-red-600">Error: {error}</div>}

        {loading && (
          <div className="p-12 text-center text-gray-500">
            Loading analytics...
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Rooms Chart */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Top Popular Rooms</h2>
              <Bar options={chartOptions} data={topRoomsChartData} />
            </div>

            {/* Daily Bookings Chart */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Daily Bookings</h2>
              <Line options={chartOptions} data={dailyBookingsChartData} />
            </div>
          </div>
        )}
      </main>
    </RoleGuard>
  );
}
