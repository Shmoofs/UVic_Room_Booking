'use client';

import { useSession, signOut } from '@/app/lib/auth';
import { Button } from '@/app/ui/button';
import { useRouter } from 'next/navigation';

export default function Page() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  if (isPending) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          {session?.user && (
            <p className="text-gray-600">
              Welcome, {session.user.name} ({session.user.email})
            </p>
          )}
        </div>
        <Button onClick={handleLogout} className="bg-red-500 hover:bg-red-400">
          Sign Out
        </Button>
      </div>
      <p>This page will show previous and upcoming bookings</p>
    </div>
  );
}