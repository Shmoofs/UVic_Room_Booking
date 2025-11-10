"use client";

import { useEffect, useState } from "react";

const cassie = "/cassie.jpg";
const herb = "/herb.jpg";

export default function SettingsPage() {
  const [username, setUsername] = useState<string>("User");

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const sessionUser = JSON.parse(
          localStorage.getItem("sessionUser") || "{}",
        );
        setUsername(
          sessionUser?.username ||
            sessionUser?.name ||
            sessionUser?.userId ||
            "User",
        );
      } catch {
        setUsername("User");
      }
    }
  }, []);

  return (
    <main className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">
        Hi <span className="text-blue-700">{username}</span>, welcome to the
        settings page
      </h1>

      <div className="flex flex-col gap-10 md:flex-row md:gap-6">
        <div className="flex-1 flex flex-col items-center">
          <div className="w-full overflow-hidden rounded-xl border-2 border-blue-100 shadow-lg">
            <img src={cassie} className="object-cover w-full h-72 md:h-96" />
          </div>
          <div className="mt-4 text-xl text-center font-medium text-gray-800">
            Cassie :)
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center">
          <div className="w-full overflow-hidden rounded-xl border-2 border-blue-100 shadow-lg">
            <img src={herb} className="object-cover w-full h-72 md:h-96" />
          </div>
          <div className="mt-4 text-xl text-center font-medium text-gray-800">
            Herb :3
          </div>
        </div>
      </div>
    </main>
  );
}
