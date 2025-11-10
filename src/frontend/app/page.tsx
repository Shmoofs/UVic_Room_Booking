"use client";

import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "";

export default function Page() {
  const router = useRouter();

  // Clear session data on mount (fresh start)
  useEffect(() => {
    const hasUser = !!localStorage.getItem("sessionUser");
    if (hasUser) return; // don't clear after login

    const clearSession = async () => {
      try {
        // Clear frontend cache for anonymous users only
        localStorage.removeItem("previousBookings");
        window.dispatchEvent(new Event("previousBookingsUpdated"));

        // Clear backend database (optional for anonymous visits)
        if (API) {
          await fetch(`${API}/bookings/clear`, { method: "DELETE" }).catch(
            () => {
              console.log("Backend not available, skipping booking clear");
            },
          );
        }
      } catch (error) {
        console.error("Failed to clear session data:", error);
      }
    };

    clearSession();
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-xl border border-gray-200">
        {/* UVic Logo */}
        <div className="mx-auto mb-8 w-48">
          <Image
            src="/uvic-crest.webp"
            width={280}
            height={140}
            alt="Uvic Crest"
          />
        </div>

        {/* Header Text */}
        <h1 className="text-center text-2xl font-bold text-gray-900">
          Welcome to UVic Room Booking
        </h1>
        <p className="mt-2 text-center text-sm text-gray-600">
          Please log in to manage or book rooms.
        </p>

        {/* Login Button */}
        <div className="mt-8">
          <button
            onClick={() => router.push("/login")}
            className="flex w-full items-center justify-center gap-3 rounded-lg bg-blue-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-400"
          >
            <span>Log in</span> <ArrowRightIcon className="w-5 md:w-6" />
          </button>
        </div>
      </div>
    </main>
  );
}
