'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import RegistrarGuard from '@/app/registrar/RegistrarGuard';

export default function RegistrarAnalyticsPage() {
  const router = useRouter();
  return (
    <RegistrarGuard>
      <main className="p-6 container mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Analytics</h1>
          <button
            type="button"
            onClick={() => router.push('/registrar/dashboard')}
            className="px-3 py-1 rounded border bg-gray-50"
          >
            Back
          </button>
        </div>

        <div className="rounded border border-gray-200 p-6 bg-white">
          <p className="text-gray-600">This page is intentionally blank. Implement analytics and reports here.</p>
        </div>
      </main>
    </RegistrarGuard>
  );
}