"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import React from "react";

export default function RegistrarGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      const raw =
        typeof window !== "undefined"
          ? localStorage.getItem("sessionUser")
          : null;
      const user = raw ? JSON.parse(raw) : null;
      if (user && user.role === "REGISTRAR") {
        setAllowed(true);
        return;
      }
    } catch (e) {
      // ignore parse errors
    }
    setAllowed(false);
    // redirect after a short tick so UX is smooth
    const t = setTimeout(() => router.replace("/"), 50);
    return () => clearTimeout(t);
  }, [router]);

  if (allowed === null) {
    // still checking
    return null;
  }

  if (allowed === false) {
    return (
      <div className="p-6 text-center text-red-600">
        Access denied. Redirecting...
      </div>
    );
  }

  return <>{children}</>;
}
