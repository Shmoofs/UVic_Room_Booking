'use client';

import { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const AUTH_BASE = `${API}/auth`;

const getRedirectUrl = (role: string) => {
  switch (role) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'REGISTRAR':
      // points to the registrar dashboard we created
      return '/registrar/dashboard';
    case 'STAFF':
      return '/dashboard/bookings';
    default:
      return '/dashboard'; // fallback
  }
};

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch(`${AUTH_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Login failed');
      }

      const { user, token } = await res.json();
      
      // Store both token and user
      localStorage.setItem('token', token);
      localStorage.setItem('sessionUser', JSON.stringify(user));

      // Redirect based on user role using window.location
      window.location.href = getRedirectUrl(user.role);
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4 p-8 bg-white rounded shadow">
        <h1 className="text-2xl font-bold">Login</h1>
        {error && <div className="text-red-600">{error}</div>}
        
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full p-2 border rounded"
          required
        />
        
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-2 border rounded"
          required
        />
        
        <button type="submit" className="w-full p-2 bg-blue-600 text-white rounded hover:bg-blue-700">
          Sign In
        </button>
      </form>
    </div>
  );
}