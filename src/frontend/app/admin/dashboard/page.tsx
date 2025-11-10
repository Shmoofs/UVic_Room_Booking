"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import RoleGuard from "@/app/components/RoleGuard";
import { apiFetch } from "@/app/lib/api";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type HealthResponse = {
  ok: boolean;
  db?: string;
  timestamp?: string;
  error?: string;
};

export default function AdminDashboard() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [username, setUsername] = useState<string>("Admin");
  const router = useRouter();

  useEffect(() => {
    // Load username from localStorage
    const sessionUserStr = localStorage.getItem("sessionUser");
    if (sessionUserStr) {
      try {
        const sessionUser = JSON.parse(sessionUserStr);
        setUsername(sessionUser?.username || sessionUser?.name || "Admin");
      } catch (err) {
        console.error("Failed to parse sessionUser:", err);
      }
    }

    const checkHealth = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await apiFetch(`${API}/admin/health`);
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || `HTTP ${res.status}`);
        }
        const data = await res.json();
        setHealth(data);
      } catch (err: any) {
        console.error("Health check failed:", err);
        setError(err.message || "Failed to fetch health status");
        setHealth(null);
      } finally {
        setLoading(false);
      }
    };

    checkHealth();
  }, []);

  const signOut = () => {
    try {
      localStorage.removeItem("token");
      localStorage.removeItem("sessionUser");
    } catch (e) {
      console.warn("Failed to clear localStorage on sign out", e);
    }
    // navigate to login page
    router.push("/login");
  };

  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <main className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Admin Portal
          </h1>
          <p className="text-lg text-gray-600">Welcome back, {username}!</p>
        </div>

        {/* Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Link href="/admin/health">
            <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 cursor-pointer border-l-4 border-green-500">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900">
                  System Health
                </h3>
              </div>
              <p className="text-gray-600 text-sm">
                Monitor database and server status
              </p>
            </div>
          </Link>

          <Link href="/admin/config">
            <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 cursor-pointer border-l-4 border-blue-500">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900">
                  Configuration
                </h3>
              </div>
              <p className="text-gray-600 text-sm">
                Manage system settings and configs
              </p>
            </div>
          </Link>

          <Link href="/admin/audit">
            <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 cursor-pointer border-l-4 border-purple-500">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-purple-600"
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
                </div>
                <h3 className="text-xl font-semibold text-gray-900">
                  Audit Logs
                </h3>
              </div>
              <p className="text-gray-600 text-sm">
                View system activity and changes
              </p>
            </div>
          </Link>
        </div>

        {/* System Health Overview */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-semibold mb-4">
            System Health Overview
          </h2>

          {loading && (
            <div className="flex items-center gap-2 text-gray-600">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
              <span>Checking system health...</span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded p-4 text-red-800">
              <p className="font-semibold">Error</p>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {!loading && !error && health && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="font-medium text-gray-700">Status:</span>
                {health.ok ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                    <span className="w-2 h-2 bg-green-600 rounded-full"></span>
                    Healthy
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
                    <span className="w-2 h-2 bg-red-600 rounded-full"></span>
                    Unhealthy
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-medium text-gray-700">Database:</span>
                {health.db === "ok" ? (
                  <span className="text-green-600 font-medium">Connected</span>
                ) : (
                  <span className="text-red-600 font-medium">
                    {health.error || "Connection failed"}
                  </span>
                )}
              </div>

              {health.timestamp && (
                <div className="flex items-center gap-3">
                  <span className="font-medium text-gray-700">Last Check:</span>
                  <span className="text-gray-600 font-mono text-sm">
                    {new Date(health.timestamp).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* System Info */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-6">
            <h3 className="font-semibold text-blue-900 mb-3 text-lg">
              System Information
            </h3>
            <ul className="space-y-2 text-sm text-blue-800">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                <span>Backend: {API}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                <span>
                  Environment: {process.env.NODE_ENV || "development"}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                <span>Role: Administrator</span>
              </li>
            </ul>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-lg p-6">
            <h3 className="font-semibold text-purple-900 mb-3 text-lg">
              Quick Stats
            </h3>
            <ul className="space-y-2 text-sm text-purple-800">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-purple-600 rounded-full"></span>
                <span>
                  Database: {health?.db === "ok" ? "Connected" : "Disconnected"}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-purple-600 rounded-full"></span>
                <span>
                  Status: {health?.ok ? "Operational" : "Issues Detected"}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-purple-600 rounded-full"></span>
                <span>Uptime: Active</span>
              </li>
            </ul>
          </div>
        </div>
      </main>

      {/* Sign out button - fixed bottom-left */}
      <button
        onClick={signOut}
        className="fixed left-4 bottom-4 z-50 flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-md shadow hover:bg-gray-50 text-sm text-gray-700"
        aria-label="Sign out"
      >
        <svg
          className="w-4 h-4 text-gray-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h5a2 2 0 012 2v1"
          />
        </svg>
        Sign out
      </button>
    </RoleGuard>
  );
}
