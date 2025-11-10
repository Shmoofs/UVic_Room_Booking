"use client";

import { useRouter } from "next/navigation";
import RoleGuard from "@/app/components/RoleGuard";
import {
  BuildingOfficeIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  UserGroupIcon,
  SparklesIcon,
  ArrowRightOnRectangleIcon, // <-- 1. Import new icon
} from "@heroicons/react/24/outline";

// A reusable card component for the dashboard
function DashboardCard({
  title,
  description,
  icon: Icon,
  href,
}: {
  title: string;
  description: string;
  icon: React.ElementType;
  href: string;
}) {
  const router = useRouter();
  return (
    <button
      onClick={() => router.push(href)}
      className="group relative block rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-lg hover:border-blue-500"
    >
      <div className="flex items-start gap-4">
        <span className="rounded-lg bg-blue-50 p-3 text-blue-600">
          <Icon className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600">
            {title}
          </h2>
          <p className="mt-1 text-sm text-gray-600">{description}</p>
        </div>
      </div>
    </button>
  );
}

export default function RegistrarDashboard() {
  const router = useRouter(); // <-- 2. Ensure router is here

  // --- 3. ADD THIS SIGN-OUT FUNCTION ---
  const handleSignOut = () => {
    // Clear the user's session data
    localStorage.removeItem("token");
    localStorage.removeItem("sessionUser");

    // Redirect to the homepage
    window.location.href = "/";
  };
  // --- END OF NEW FUNCTION ---

  return (
    <RoleGuard allowedRoles={["REGISTRAR", "STAFF"]}>
      <main className="p-6 max-w-6xl mx-auto">
        {/* --- 4. UPDATED THE HEADER --- */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Registrar Dashboard
            </h1>
            <p className="text-gray-600">
              Manage system resources, bookings, and user access.
            </p>
          </div>
          <button
            onClick={handleSignOut}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
          >
            <ArrowRightOnRectangleIcon className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
        {/* --- END OF HEADER UPDATE --- */}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <DashboardCard
            title="Room Maintenance"
            description="Update room capacity and manage maintenance schedules."
            icon={BuildingOfficeIcon}
            href="/registrar/rooms"
          />
          <DashboardCard
            title="Manage Bookings"
            description="Approve, deny, or cancel active user bookings."
            icon={CalendarDaysIcon}
            href="/registrar/bookings"
          />
          <DashboardCard
            title="Analytics"
            description="View booking statistics and top-used rooms."
            icon={ChartBarIcon}
            href="/registrar/analytics"
          />
          <DashboardCard
            title="User Management"
            description="View and manage user permissions and blocks."
            icon={UserGroupIcon}
            href="/registrar/users"
          />
          <DashboardCard
            title="Schedule Integrity"
            description="Analyze and optimize room utilization to prevent waste."
            icon={SparklesIcon}
            href="/registrar/integrity"
          />
        </div>
      </main>
    </RoleGuard>
  );
}
