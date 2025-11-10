"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type RoleGuardProps = {
  allowedRoles: string[];
  children: React.ReactNode;
};

export default function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    const sessionUserStr = localStorage.getItem("sessionUser");
    if (!sessionUserStr) {
      // No user logged in
      router.replace("/login");
      return;
    }

    try {
      const sessionUser = JSON.parse(sessionUserStr);
      const userRole = sessionUser?.role;

      if (!userRole || !allowedRoles.includes(userRole)) {
        // User role not allowed
        router.replace("/login");
        return;
      }

      // User is authorized
      setIsAuthorized(true);
    } catch (error) {
      console.error("Failed to parse sessionUser:", error);
      router.replace("/login");
    }
  }, [allowedRoles, router]);

  // Don't render children until authorization check is complete
  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return <>{children}</>;
}
