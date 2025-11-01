'use client';

import { useRouter } from 'next/navigation';
import React from 'react';
import RegistrarGuard from '@/app/registrar/RegistrarGuard';

export default function RegistrarDashboardPage() {
  const router = useRouter();

  const cards = [
    { id: 'rooms', title: 'Manage Rooms & Time Slots', desc: 'Create, edit or remove rooms and their available time slots.', href: '/registrar/rooms' },
    { id: 'conflicts', title: 'Conflict Escalation', desc: 'View and resolve booking conflicts escalated for registrar attention.', href: '/registrar/conflicts' },
    { id: 'analytics', title: 'Analytics', desc: 'Usage stats and trends to inform capacity and schedule decisions.', href: '/registrar/analytics' },
    { id: 'integrity', title: 'Schedule Integrity', desc: 'Run integrity checks and repair overlapping or invalid bookings.', href: '/registrar/schedule' },
  ];

  return (
    <RegistrarGuard>
      <main className="p-6 container mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Registrar Dashboard</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {cards.map(c => (
            <button
              key={c.id}
              type="button"
              onClick={() => router.push(c.href)}
              className="text-left bg-white border rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow duration-150 flex flex-col justify-between h-32"
            >
              <div>
                <div className="text-lg font-semibold mb-1">{c.title}</div>
                <div className="text-sm text-gray-600">{c.desc}</div>
              </div>
              <div className="mt-3 text-sm text-indigo-600 font-medium">Open →</div>
            </button>
          ))}
        </div>
      </main>
    </RegistrarGuard>
  );
}