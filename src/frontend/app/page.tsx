'use client';

import { ArrowRightIcon } from '@heroicons/react/24/outline';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useEffect } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL ?? '';

export default function Page() {
  const router = useRouter();

  // Clear session data on mount (fresh start)
  useEffect(() => {
    const hasUser = !!localStorage.getItem('sessionUser');
    if (hasUser) return; // don't clear after login

    const clearSession = async () => {
      try {
        // Clear frontend cache for anonymous users only
        localStorage.removeItem('previousBookings');
        window.dispatchEvent(new Event('previousBookingsUpdated'));

        // Clear backend database (optional for anonymous visits)
        if (API) {
          await fetch(`${API}/bookings/clear`, { method: 'DELETE' }).catch(() => {
            console.log('Backend not available, skipping booking clear');
          });
        }
      } catch (error) {
        console.error('Failed to clear session data:', error);
      }
    };

    clearSession();
  }, []);

  return (
    <main className="flex min-h-screen flex-col p-6">
      <div className="h-12 w-12 text-white md:w-40 md:pb-20">
        <Image
          src="/uvic-crest.webp"
          width={280}
          height={140}
          alt="Uvic Crest"
        />
      </div>
      <div className="mt-4 flex grow flex-col gap-4 md:flex-row">
        <div className="flex flex-col justify-center gap-6 rounded-lg bg-gray-50 px-6 py-10 md:w-2/5 md:px-20">
          <p className="text-xl text-gray-800 md:text-3xl md:leading-normal">
            <strong>UVic Room Booking</strong> <br />
            Please Login to get started
          </p>
          <button
            onClick={() => router.push('/login')}
            className="flex items-center gap-5 self-start rounded-lg bg-blue-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-400 md:text-base"
          >
            <span>Log in</span> <ArrowRightIcon className="w-5 md:w-6" />
          </button>
        </div>
        <div className="flex items-center justify-center p-6 md:w-3/5 md:px-28 md:py-12">
          {/* Empty space for future content */}
        </div>
      </div>
    </main>
  );
}
