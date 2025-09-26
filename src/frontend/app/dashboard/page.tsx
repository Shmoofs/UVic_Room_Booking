'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated, signOut } from '@/lib/auth';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format } from 'date-fns';

type Slot = {
  id: number;
  slot_time: string;
  is_available: number;
};

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/signin');
    } else {
      setUser(storedUser);
    }
  }, [router]);

  useEffect(() => {
    if (selectedDate) {
      fetchSlots();
    }
  }, [selectedDate]);

  const fetchSlots = async () => {
    setLoading(true);
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const res = await fetch(`/api/slots?date=${dateStr}`);
    const data = await res.json();
    setSlots(data.slots);
    setLoading(false);
  };

  const handleLogout = () => {
    signOut();
    router.push('/signin');
  };

  const handleBook = async (slotId: number) => {
    const res = await fetch('/api/book', {
      method: 'POST',
      body: JSON.stringify({
        slot_id: slotId,
        customer_name: user,
        customer_email: `${user?.toLowerCase().replace(/\s/g, '')}@example.com`,
        appointment_date: format(selectedDate, 'yyyy-MM-dd'),
      }),
    });

    if (res.ok) {
      alert('✅ Appointment booked!');
      fetchSlots();
    } else {
      alert('❌ Booking failed');
    }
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

      <div className="mb-6">
        <label className="block mb-2 font-medium">Select a date:</label>
        <DatePicker
          selected={selectedDate}
          onChange={(date: Date) => setSelectedDate(date)}
          className="border px-3 py-2 rounded w-60"
          dateFormat="yyyy-MM-dd"
        />
      </div>

      <section>
        <h2 className="text-xl font-semibold mb-4">Available Time Slots</h2>
        {loading ? (
          <p>Loading...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {slots.length === 0 ? (
              <p>No slots available.</p>
            ) : (
              slots.map((slot) => (
                <div key={slot.id} className="border rounded p-4 shadow">
                  <h3 className="text-lg font-bold">{slot.slot_time}</h3>
                  <p>{slot.is_available ? 'Available' : 'Booked'}</p>
                  {slot.is_available && (
                    <button
                      onClick={() => handleBook(slot.id)}
                      className="mt-2 bg-blue-500 text-white px-3 py-1 rounded"
                    >
                      Book Now
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </main>
  );
}
