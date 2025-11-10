"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ArrowRightIcon,
  LockClosedIcon,
  UserIcon,
} from "@heroicons/react/24/solid";
import { ExclamationCircleIcon } from "@heroicons/react/24/outline";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const AUTH_BASE = `${API}/auth`;

const getRedirectUrl = (role: string) => {
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "REGISTRAR":
      // points to the registrar dashboard we created
      return "/registrar/dashboard";
    case "STAFF":
      // This is the main booking page for staff
      return "/dashboard/bookings";
    default:
      return "/dashboard"; // fallback
  }
};

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${AUTH_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const payload = await safeJson(res);
      if (!payload) {
        throw new Error("Empty response from server");
      }

      if (!res.ok) {
        const message =
          typeof payload === "string"
            ? payload
            : payload?.message || payload?.error || "";
        throw new Error(message || "Login failed");
      }

      const { user, token } = payload;

      // Store both token and user
      localStorage.setItem("token", token);
      localStorage.setItem("sessionUser", JSON.stringify(user));

      // Redirect based on user role using window.location
      window.location.href = getRedirectUrl(user.role);
    } catch (err: any) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const safeJson = async (res: Response) => {
    const text = await res.text();
    if (!text) {
      return null;
    }
    try {
      return JSON.parse(text);
    } catch {
      console.error("Failed to parse JSON response:", text);
      return text;
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white p-6">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-xl border border-gray-200">
        {/* UVic Logo */}
        <div className="mx-auto mb-6 w-48">
          <Image
            src="/uvic-crest.webp"
            width={280}
            height={140}
            alt="Uvic Crest"
          />
        </div>

        {/* Header Text */}
        <h1 className="text-center text-2xl font-bold text-gray-900">
          Log in to your account
        </h1>

        {/* Error Message */}
        {error && (
          <div className="mt-4 rounded-md bg-red-50 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <ExclamationCircleIcon
                  className="h-5 w-5 text-red-400"
                  aria-hidden="true"
                />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">{error}</h3>
              </div>
            </div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium text-gray-700"
            >
              Username
            </label>
            <div className="relative mt-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <UserIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="username"
                type="text"
                placeholder="Your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="block w-full rounded-md border-gray-300 pl-10 shadow-sm"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700"
            >
              Password
            </label>
            <div className="relative mt-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <LockClosedIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="password"
                type="password"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full rounded-md border-gray-30f0 pl-10 shadow-sm"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-lg bg-blue-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-400 disabled:bg-gray-400"
          >
            {loading ? "Signing in..." : "Sign In"}
            {!loading && <ArrowRightIcon className="w-5 md:w-6" />}
          </button>
        </form>

        <div className="mt-6 text-center">
          <a href="/" className="text-sm text-gray-600 hover:text-blue-500">
            Back to Home
          </a>
        </div>
      </div>
    </main>
  );
}
