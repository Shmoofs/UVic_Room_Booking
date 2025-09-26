'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated, signOut } from '@/lib/auth';

type Slot = {
  id: number;
  slot_time: string;
  is_available: number;
};

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/signin');
    } else {
      setUser(storedUser);
    }

    fetch('/api/slots')
      .then((res) => res.json())
      .then((data) => setSlots(data.slots));
  }, [router]);

  const handleLogout = () => {
    signOut();
    router.push('/signin');
  };

  if (!user) return null;

  return (
    <main className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Welcome, {user}</h1>
        <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded">
          Sign Out
        </button>
      </div>

      <section>
        <h2 className="text-xl font-semibold mb-4">Available Time Slots</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {slots.map((slot) => (
            <div key={slot.id} className="border rounded p-4 shadow">
              <h3 className="text-lg font-bold">{slot.slot_time}</h3>
              <p>{slot.is_available ? 'Available' : 'Booked'}</p>
              {slot.is_available && (
                <button className="mt-2 bg-blue-500 text-white px-3 py-1 rounded">
                  Book Now
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
