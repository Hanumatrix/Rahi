'use client';

/**
 * Video Consultations Index Page
 * 
 * Lists all appointments that are available for video consultation.
 * Doctors and patients can see their upcoming/active consultations
 * and join video calls directly from here.
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import OfflineIndicator from '@/components/OfflineIndicator';

interface Appointment {
  _id: string;
  patientId: {
    _id: string;
    name: string;
    avatar: string;
  };
  doctorId: {
    _id: string;
    name: string;
    avatar: string;
    specialization: string;
  };
  assessmentId?: {
    predictedCondition: string;
    urgency: string;
  };
  scheduledAt: string;
  status: string;
  reason?: string;
}

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function getTimeAgo(dateStr: string): string {
  const diff = new Date(dateStr).getTime() - Date.now();
  const absDiff = Math.abs(diff);
  const mins = Math.floor(absDiff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);

  if (diff > 0) {
    // Future
    if (mins < 60) return `in ${mins}m`;
    if (hours < 24) return `in ${hours}h`;
    return `in ${days}d`;
  } else {
    // Past
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  }
}

export default function ConsultationsPage() {
  const { user, isLoading } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchAppointments();
  }, [user]);

  const fetchAppointments = async () => {
    try {
      const res = await fetch('/api/appointments');
      if (res.ok) {
        const data = await res.json();
        setAppointments(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="spinner !w-10 !h-10 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  const isDoctor = user?.role === 'doctor';

  // Filter to only pending/confirmed (active) appointments
  const activeAppointments = appointments.filter(
    (a) => a.status === 'pending' || a.status === 'confirmed'
  );
  const completedAppointments = appointments.filter(
    (a) => a.status === 'completed'
  );

  return (
    <div className="min-h-screen flex flex-col">
      <OfflineIndicator />

      {/* Header */}
      <header className="app-header">
        <div className="app-header-inner">
          <Link href={isDoctor ? '/dashboard/doctor' : '/dashboard/patient'} className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs">
              RC
            </div>
            <span className="font-semibold text-white">Rahi</span>
          </Link>

          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/8 border border-cyan-500/15">
            <span className="text-xs">📹</span>
            <span className="text-xs text-cyan-400 font-medium">Video Consultations</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-300">{user?.name}</span>
            <Link
              href={isDoctor ? '/dashboard/doctor' : '/dashboard/patient'}
              className="text-xs text-gray-500 hover:text-white transition px-2.5 py-1 rounded-md border border-white/8 hover:border-white/15"
            >
              ← Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 max-w-5xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-1">Video Consultations</h1>
          <p className="text-gray-400 text-sm">
            {isDoctor
              ? 'Start or join video calls with your patients'
              : 'Join video calls with your doctor'}
          </p>
        </div>

        {/* Active Consultations */}
        <section className="mb-10">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <h2 className="text-lg font-semibold text-white">
              Active Appointments ({activeAppointments.length})
            </h2>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="spinner"></div>
            </div>
          ) : activeAppointments.length === 0 ? (
            <div className="text-center py-12 rounded-2xl border border-white/5 bg-white/[0.02]">
              <div className="text-5xl mb-4">📹</div>
              <p className="text-gray-400 mb-1">No active consultations</p>
              <p className="text-gray-500 text-sm">
                {isDoctor
                  ? 'Confirmed appointments will appear here for video calls'
                  : 'Book an appointment to start a video consultation'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {activeAppointments.map((apt) => {
                const remoteName = isDoctor
                  ? apt.patientId?.name || 'Unknown Patient'
                  : apt.doctorId?.name ? `Dr. ${apt.doctorId.name}` : 'Unknown Doctor';
                const remoteInitials = isDoctor
                  ? getInitials(apt.patientId?.name || '?')
                  : getInitials(apt.doctorId?.name || '?');

                return (
                  <div
                    key={apt._id}
                    className="rounded-2xl border border-white/5 bg-white/[0.02] p-5 hover:border-cyan-500/20 hover:bg-white/[0.04] transition-all group"
                  >
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center text-sm font-semibold text-cyan-300 shrink-0">
                        {remoteInitials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-white truncate">{remoteName}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {new Date(apt.scheduledAt).toLocaleDateString('en-US', {
                            weekday: 'short', month: 'short', day: 'numeric',
                          })}
                          {' · '}
                          {new Date(apt.scheduledAt).toLocaleTimeString([], {
                            hour: '2-digit', minute: '2-digit',
                          })}
                          {' · '}
                          <span className="text-gray-400">{getTimeAgo(apt.scheduledAt)}</span>
                        </p>
                      </div>
                      <span className={`status-pill status-${apt.status}`}>
                        {apt.status}
                      </span>
                    </div>

                    {apt.assessmentId && (
                      <div className="flex items-center gap-2 mb-4 text-xs">
                        <span className={`badge-urgency-${apt.assessmentId.urgency}`}>
                          {apt.assessmentId.urgency}
                        </span>
                        <span className="text-gray-400">{apt.assessmentId.predictedCondition}</span>
                      </div>
                    )}

                    {apt.reason && (
                      <p className="text-xs text-gray-500 mb-4 line-clamp-2">
                        Reason: {apt.reason}
                      </p>
                    )}

                    <Link
                      href={`/consultation/${apt._id}`}
                      className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-cyan-300 text-sm font-medium hover:from-cyan-500/30 hover:to-purple-500/30 transition border border-cyan-500/10 group-hover:border-cyan-500/20"
                    >
                      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      {isDoctor ? 'Start Video Call' : 'Join Video Call'}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Completed Consultations */}
        {completedAppointments.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-gray-400 mb-4">
              Completed ({completedAppointments.length})
            </h2>
            <div className="space-y-2">
              {completedAppointments.slice(0, 5).map((apt) => {
                const remoteName = isDoctor
                  ? apt.patientId?.name || 'Unknown Patient'
                  : apt.doctorId?.name ? `Dr. ${apt.doctorId.name}` : 'Unknown Doctor';

                return (
                  <Link
                    key={apt._id}
                    href={`/consultation/${apt._id}`}
                    className="flex items-center gap-4 p-4 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] transition group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 text-xs shrink-0">
                      ✅
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-300 group-hover:text-white transition">{remoteName}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(apt.scheduledAt).toLocaleDateString()} · {apt.assessmentId?.predictedCondition || 'General'}
                      </p>
                    </div>
                    <span className="text-xs text-gray-500 group-hover:text-gray-400 transition">
                      View Notes →
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
