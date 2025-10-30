'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const AUTH_BASE = `${API}/auth`;

export default function Page() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${AUTH_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // IMPORTANT
        body: JSON.stringify({ username: username.trim(), password: password.trim() }),
      });

      if (!res.ok) {
        let msg = 'Invalid credentials';
        try {
          const data = await res.clone().json();
          msg = (data?.message || data?.error || msg);
        } catch {
          try {
            const text = await res.text();
            if (text) msg = text;
          } catch {}
        }
        setError(msg);
        return;
      }

      const { user } = await res.json();
      localStorage.setItem('sessionUser', JSON.stringify(user));

      const target = '/dashboard';
      router.replace(target);
      setTimeout(() => {
        if (location.pathname !== target) window.location.assign(target);
      }, 50);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen grid place-items-center p-6 bg-gray-50">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded border border-gray-200 p-6 shadow-sm bg-white">
        <h1 className="text-2xl font-semibold mb-6 text-center">UVic Room Booking</h1>
        {error && <div className="mb-4 p-3 text-sm text-red-600 bg-red-50 rounded border border-red-200">{error}</div>}
        <label className="block mb-4">
          <span className="block text-sm font-medium mb-1">Username</span>
          <input className="w-full border rounded p-2" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label className="block mb-6">
          <span className="block text-sm font-medium mb-1">Password</span>
          <input type="password" className="w-full border rounded p-2" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        <button type="submit" disabled={submitting} className="w-full rounded bg-blue-600 text-white py-2.5 hover:bg-blue-700 disabled:opacity-60">
          {submitting ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </main>
  );
}