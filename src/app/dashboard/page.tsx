'use client';

/**
 * Dashboard Redirect Page
 * 
 * Redirects users to their role-specific dashboard
 * with a branded loading animation.
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function DashboardPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login');
      } else if (user.role === 'doctor') {
        router.push('/dashboard/doctor');
      } else {
        router.push('/dashboard/patient');
      }
    }
  }, [user, isLoading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-bold text-xl animate-pulse shadow-lg shadow-cyan-500/20">
          RC
        </div>
        <h2 className="text-lg font-semibold mb-1 text-white">Rahi</h2>
        <p className="text-gray-500 text-sm">Preparing your dashboard…</p>
        <div className="mt-6 flex justify-center">
          <div className="spinner !w-6 !h-6"></div>
        </div>
      </div>
    </div>
  );
}
