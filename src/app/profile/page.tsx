'use client';

/**
 * Profile Page
 * 
 * Displays user profile information for both doctors and patients.
 * Allows viewing account details and basic info.
 */

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import OfflineIndicator from '@/components/OfflineIndicator';

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function ProfilePage() {
  const { user, isLoading, logout } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="spinner !w-10 !h-10 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-card-static p-8 text-center max-w-md">
          <div className="text-5xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold mb-2">Not Logged In</h2>
          <p className="text-gray-400 mb-4">Please log in to view your profile.</p>
          <Link href="/login" className="btn-primary">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const isDoctor = user.role === 'doctor';
  const dashboardLink = isDoctor ? '/dashboard/doctor' : '/dashboard/patient';

  return (
    <div className="min-h-screen flex flex-col">
      <OfflineIndicator />

      {/* Header */}
      <header className="app-header">
        <div className="app-header-inner">
          <Link href={dashboardLink} className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs">
              RC
            </div>
            <span className="font-semibold text-white">Rahi</span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href={dashboardLink}
              className="text-xs text-gray-500 hover:text-white transition px-2.5 py-1 rounded-md border border-white/8 hover:border-white/15"
            >
              ← Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 max-w-3xl mx-auto w-full">
        {/* Profile Card */}
        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-8 mb-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar */}
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-cyan-500/30 to-purple-500/30 flex items-center justify-center text-3xl font-bold text-cyan-300 border border-cyan-500/10 shrink-0">
              {getInitials(user.name)}
            </div>

            {/* Info */}
            <div className="text-center sm:text-left flex-1">
              <h1 className="text-2xl font-bold mb-1">
                {isDoctor ? 'Dr. ' : ''}{user.name}
              </h1>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-3">
                <span
                  className="px-3 py-1 rounded-full text-xs font-medium border"
                  style={{
                    background: isDoctor ? 'rgba(6, 182, 212, 0.1)' : 'rgba(168, 85, 247, 0.1)',
                    color: isDoctor ? '#22d3ee' : '#c084fc',
                    borderColor: isDoctor ? 'rgba(6, 182, 212, 0.15)' : 'rgba(168, 85, 247, 0.15)',
                  }}
                >
                  {isDoctor ? '👨‍⚕️ Doctor' : '👤 Patient'}
                </span>
                {isDoctor && user.specialization && (
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/5 text-gray-300 border border-white/8">
                    {user.specialization}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-400">{user.email}</p>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Account Details</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-white/5">
              <span className="text-sm text-gray-400">Full Name</span>
              <span className="text-sm text-white font-medium">{user.name}</span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-white/5">
              <span className="text-sm text-gray-400">Email</span>
              <span className="text-sm text-white font-medium">{user.email}</span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-white/5">
              <span className="text-sm text-gray-400">Role</span>
              <span className="text-sm text-white font-medium capitalize">{user.role}</span>
            </div>
            {isDoctor && user.specialization && (
              <div className="flex items-center justify-between py-3 border-b border-white/5">
                <span className="text-sm text-gray-400">Specialization</span>
                <span className="text-sm text-white font-medium">{user.specialization}</span>
              </div>
            )}
            {user.phone && (
              <div className="flex items-center justify-between py-3 border-b border-white/5">
                <span className="text-sm text-gray-400">Phone</span>
                <span className="text-sm text-white font-medium">{user.phone}</span>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-6">
          <h2 className="text-lg font-semibold mb-4">Actions</h2>
          <div className="space-y-3">
            <Link
              href={dashboardLink}
              className="flex items-center gap-3 w-full p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] transition border border-white/5 text-sm text-gray-300 hover:text-white"
            >
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Go to Dashboard
            </Link>

            {showLogoutConfirm ? (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/15">
                <span className="text-sm text-red-300 flex-1">Are you sure you want to logout?</span>
                <button
                  onClick={logout}
                  className="px-4 py-1.5 rounded-lg bg-red-500/20 text-red-300 text-xs font-medium hover:bg-red-500/30 transition"
                >
                  Yes, Logout
                </button>
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="px-4 py-1.5 rounded-lg bg-white/5 text-gray-400 text-xs font-medium hover:bg-white/10 transition"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowLogoutConfirm(true)}
                className="flex items-center gap-3 w-full p-3 rounded-xl bg-white/[0.03] hover:bg-red-500/10 transition border border-white/5 hover:border-red-500/15 text-sm text-gray-300 hover:text-red-300"
              >
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Logout
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
