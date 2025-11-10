"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type SessionUser = {
  id?: string | number;
  username?: string;
  role?: string;
};

function classNames(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

function normalizePath(p: string) {
  if (!p) return "/";
  return p.endsWith("/") && p !== "/" ? p.slice(0, -1) : p;
}

function isActive(pathname: string, href: string) {
  // Exact match only
  return normalizePath(pathname) === normalizePath(href);
}

const links = [
  { name: "Home", href: "/dashboard" },
  {
    name: "Book a Room",
    href: "/dashboard/bookings",
  },
  { name: "Settings", href: "/dashboard/settings" },
];

export default function NavLinks() {
  const pathname = usePathname();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("sessionUser");
      if (!raw) return;
      const parsed: SessionUser = JSON.parse(raw);
      setRole(parsed?.role ?? null);
    } catch {
      setRole(null);
    }
  }, []);

  const adminLinks = [
    { name: "Admin Dashboard", href: "/admin/dashboard" },
    { name: "System Health", href: "/admin/health" },
    { name: "Configuration", href: "/admin/config" },
    { name: "Audit Logs", href: "/admin/audit" },
  ];

  return (
    <nav className="flex flex-col gap-1">
      {links.map((link) => {
        const active = isActive(pathname, link.href);
        return (
          <Link
            key={link.name}
            href={link.href}
            className={classNames(
              "flex h-[48px] grow items-center justify-center gap-2 rounded-md p-3 text-sm font-medium transition-colors",
              "hover:bg-sky-100 hover:text-blue-600",
              active && "bg-sky-100 text-blue-600",
            )}
          >
            <p className="hidden md:block">{link.name}</p>
          </Link>
        );
      })}

      {role === "ADMIN" && (
        <div className="mt-2">
          <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            Admin
          </div>
          <ul className="space-y-1">
            {adminLinks.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={classNames(
                      "block rounded-md px-3 py-2 text-sm transition-colors",
                      "hover:bg-gray-100 text-gray-700",
                      active &&
                        "bg-blue-50 text-blue-700 font-semibold border-l-4 border-blue-600",
                    )}
                  >
                    {link.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </nav>
  );
}

export { NavLinks };
