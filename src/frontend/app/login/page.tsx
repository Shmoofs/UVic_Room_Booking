'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL ?? '';

export default function Page() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username || !password) return setError('Enter username and password.');
    setSubmitting(true);
    try {
      // Optional: call your auth API here
      if (API) {
        await fetch(`${API}/bookings/clear`, { method: 'DELETE' }).catch(() => {});
      }
      localStorage.setItem('sessionUser', JSON.stringify({ username }));
      localStorage.removeItem('previousBookings');
      router.push('/dashboard');
    } catch (err: any) {
      setError(err?.message ?? 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded border border-gray-200 p-6 shadow-sm bg-white">
        <h1 className="text-xl font-semibold mb-4">Login</h1>
        {error && <div className="mb-3 text-sm text-red-600">{error}</div>}
        <label className="block mb-3">
          <span className="block text-sm mb-1">Username</span>
          <input className="w-full border rounded p-2" value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label className="block mb-4">
          <span className="block text-sm mb-1">Password</span>
          <input type="password" className="w-full border rounded p-2" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button type="submit" disabled={submitting} className="w-full rounded bg-blue-600 text-white py-2 hover:bg-blue-700 disabled:opacity-60">
          {submitting ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </main>
  );
}