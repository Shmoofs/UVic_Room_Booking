'use client';

import { ArrowRightIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL ?? '';

export default function Page() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Clear both frontend cache AND backend database on login/mount
  useEffect(() => {
    const clearSession = async () => {
      try {
        // Clear frontend cache
        localStorage.removeItem('previousBookings');
        window.dispatchEvent(new Event('previousBookingsUpdated'));

        // Clear backend database
        if (API) {
          await fetch(`${API}/bookings/clear`, { method: 'DELETE' });
        }
      } catch (error) {
        console.error('Failed to clear session data:', error);
      }
    };

    clearSession();
  }, []);

  // Clear client cache when user logs in (new session -> fresh slate)
  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      try {
        localStorage.removeItem('previousBookings');
        // Notify any dashboards to reload view
        window.dispatchEvent(new Event('previousBookingsUpdated'));
      } catch {}
    }
  }, [status, session]);

  useEffect(() => {
    if (session?.user) {
      router.push('/dashboard');
    }
  }, [session, router]);

  // Clear previous bookings cache on mount (fresh login/session start)
  useEffect(() => {
    try {
      localStorage.removeItem('previousBookings');
      window.dispatchEvent(new Event('previousBookingsUpdated'));
    } catch {}

    // Redirect to dashboard or login based on your auth flow
    // router.push('/dashboard');
  }, []);

  if (status === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <div>Loading...</div>
      </main>
    );
  }

  if (session?.user) {
    return null; // Will redirect to dashboard
  }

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
          <p className={`text-xl text-gray-800 md:text-3xl md:leading-normal`}>
            <strong>UVic Room Booking</strong> <br />
            Please Login or Sign Up to get started
          </p>
          <div className="flex flex-col gap-4">
            <Link
              href="/login"
              className="flex items-center gap-5 self-start rounded-lg bg-blue-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-400 md:text-base"
            >
              <span>Log in</span> <ArrowRightIcon className="w-5 md:w-6" />
            </Link>
            <Link
              href="/signup"
              className="flex items-center gap-5 self-start rounded-lg bg-green-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-green-400 md:text-base"
            >
              <span>Sign up</span> <ArrowRightIcon className="w-5 md:w-6" />
            </Link>
          </div>
        </div>
        <div className="flex items-center justify-center p-6 md:w-3/5 md:px-28 md:py-12">
          <div className="text-center text-gray-500">
            <p>Room booking system coming soon!</p>
          </div>
        </div>
      </div>
    </main>
  );
}
