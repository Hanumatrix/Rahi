'use client';

/**
 * Doctor Dashboard — Premium Redesign
 * 
 * Features:
 * - Sidebar navigation with SVG icons
 * - Animated greeting banner with specialization badge
 * - Stat cards with gradient accent bars
 * - Today's appointments as rich cards
 * - All appointments polished table
 * - Responsive sidebar
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import OfflineIndicator from '@/components/OfflineIndicator';
import { setCachedData, getCachedData, queueAppointmentStatusUpdate } from '@/lib/indexeddb';
import { requestBackgroundSync, subscribeSyncStatus } from '@/lib/sync';

interface Appointment {
  _id: string;
  patientId: {
    _id: string;
    name: string;
    avatar: string;
  };
  assessmentId?: {
    predictedCondition: string;
    urgency: string;
  };
  scheduledAt: string;
  status: string;
  reason?: string;
  isPendingSync?: boolean;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function DoctorDashboard() {
  const { user, isLoading, logout } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [usingCachedData, setUsingCachedData] = useState(false);
  const [stats, setStats] = useState({
    todayCount: 0,
    pendingCount: 0,
    completedCount: 0,
  });

  useEffect(() => {
    if (user) {
      fetchData();
    }

    const unsubscribe = subscribeSyncStatus((status) => {
      if (status.isOnline && !status.isSyncing) {
        fetchData();
      }
    });

    return () => unsubscribe();
  }, [user]);

  const fetchData = async () => {
    try {
      if (navigator.onLine) {
        const res = await fetch('/api/appointments');
        if (res.ok) {
          const data = await res.json();
          const appointmentList = data.data || [];
          setAppointments(appointmentList);
          await setCachedData('doctor_dashboard_appointments', appointmentList, 24);
          updateStats(appointmentList);
          setUsingCachedData(false);
        }
      } else {
        const cached = await getCachedData<Appointment[]>('doctor_dashboard_appointments');
        if (cached) {
          setAppointments(cached);
          updateStats(cached);
          setUsingCachedData(true);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      const cached = await getCachedData<Appointment[]>('doctor_dashboard_appointments');
      if (cached) {
        setAppointments(cached);
        updateStats(cached);
        setUsingCachedData(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const updateStats = (appointmentList: Appointment[]) => {
    const today = new Date().toDateString();
    setStats({
      todayCount: appointmentList.filter(
        (a: Appointment) => new Date(a.scheduledAt).toDateString() === today
      ).length,
      pendingCount: appointmentList.filter(
        (a: Appointment) => a.status === 'pending' || a.status === 'confirmed'
      ).length,
      completedCount: appointmentList.filter(
        (a: Appointment) => a.status === 'completed'
      ).length,
    });
  };

  const updateStatus = async (appointmentId: string, status: string) => {
    // Optimistic UI
    setAppointments(prev => prev.map(a => 
      a._id === appointmentId ? { ...a, status, isPendingSync: !navigator.onLine } : a
    ));

    try {
      if (!navigator.onLine) {
        await queueAppointmentStatusUpdate(appointmentId, status);
        await requestBackgroundSync('sync-status');
        return;
      }

      const res = await fetch(`/api/appointments/${appointmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error updating status:', error);
      await queueAppointmentStatusUpdate(appointmentId, status);
      await requestBackgroundSync('sync-status');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg animate-pulse">
            RC
          </div>
          <p className="text-gray-500 text-sm">Preparing your dashboard…</p>
        </div>
      </div>
    );
  }

  const today = new Date().toDateString();
  const todayAppointments = appointments.filter(
    (a) => new Date(a.scheduledAt).toDateString() === today
  );

  return (
    <div className="dashboard-layout">
      <OfflineIndicator />

      {/* Mobile sidebar toggle */}
      <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
        {sidebarOpen ? (
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>

      {/* Mobile overlay */}
      <div className={`sidebar-overlay ${sidebarOpen ? 'active' : ''}`} onClick={() => setSidebarOpen(false)} />

      {/* Sidebar */}
      <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <Link href="/dashboard/doctor" className="dashboard-sidebar-brand">
          <div className="brand-logo">RC</div>
          <span className="brand-name">Rahi</span>
          <span className="brand-badge" style={{ background: 'rgba(6, 182, 212, 0.1)', color: '#22d3ee', border: '1px solid rgba(6, 182, 212, 0.15)' }}>
            Doctor
          </span>
        </Link>

        <nav className="dashboard-sidebar-nav">
          <div className="sidebar-section-label">Main</div>
          
          <Link href="/dashboard/doctor" className="sidebar-nav-item active" onClick={() => setSidebarOpen(false)}>
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Dashboard
          </Link>

          <Link href="/appointments" className="sidebar-nav-item" onClick={() => setSidebarOpen(false)}>
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Appointments
            {stats.pendingCount > 0 && (
              <span className="nav-badge">{stats.pendingCount}</span>
            )}
          </Link>

          <div className="sidebar-section-label">Manage</div>

          <Link href="/consultation" className="sidebar-nav-item" onClick={() => setSidebarOpen(false)}>
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Video Consults
          </Link>

          <Link href="/profile" className="sidebar-nav-item" onClick={() => setSidebarOpen(false)}>
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            Profile
          </Link>
        </nav>

        {/* User section */}
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            {user?.name ? getInitials(user.name) : '?'}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">Dr. {user?.name}</div>
            <div className="sidebar-user-role">{user?.specialization || 'Doctor'}</div>
          </div>
          <button onClick={logout} className="dash-btn dash-btn-ghost" title="Logout">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="dashboard-content">
        {/* Greeting Banner */}
        <section className="dashboard-greeting">
          <div className="greeting-content">
            <div className="greeting-date">
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
            <h1 className="greeting-title">
              {getGreeting()}, <span className="gradient-text">Dr. {user?.name?.split(' ')[0]}</span>!
            </h1>
            <p className="greeting-subtitle">
              {user?.specialization || 'General Medicine'} • Here&apos;s your schedule for today
            </p>
          </div>
        </section>

        {/* Cached Data Indicator */}
        {usingCachedData && (
          <div style={{
            margin: '0 2rem 1rem',
            padding: '0.6rem 1rem',
            borderRadius: '10px',
            background: 'rgba(245,158,11,0.1)',
            border: '1px solid rgba(245,158,11,0.2)',
            color: '#fbbf24',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}>
            📦 Showing cached data — will refresh when you&apos;re back online
          </div>
        )}

        {/* Stat Cards */}
        <div className="stats-grid">
          <div className="dash-stat-card accent-cyan">
            <div className="stat-icon">
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="stat-value">{stats.todayCount}</div>
            <div className="stat-label">Today&apos;s Appointments</div>
          </div>

          <div className="dash-stat-card accent-amber">
            <div className="stat-icon">
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="stat-value">{stats.pendingCount}</div>
            <div className="stat-label">Pending Consultations</div>
          </div>

          <div className="dash-stat-card accent-emerald">
            <div className="stat-icon">
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="stat-value">{stats.completedCount}</div>
            <div className="stat-label">Completed</div>
          </div>
        </div>

        {/* Today's Appointments */}
        <div className="dashboard-section">
          <div className="dashboard-panel">
            <div className="panel-header">
              <div className="panel-header-left">
                <div className="panel-header-icon" style={{ background: 'rgba(6, 182, 212, 0.08)' }}>
                  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#22d3ee" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div>
                  <div className="panel-title">Today&apos;s Appointments</div>
                  <div className="panel-subtitle">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                </div>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {todayAppointments.length} appointment{todayAppointments.length !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="panel-body">
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="spinner"></div>
                </div>
              ) : todayAppointments.length === 0 ? (
                <div className="dash-empty-state">
                  <div className="dash-empty-icon">
                    <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} style={{ color: 'var(--text-muted)' }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="dash-empty-title">No appointments today</div>
                  <div className="dash-empty-desc">Enjoy your free day!</div>
                </div>
              ) : (
                <>
                  {todayAppointments.map((apt) => (
                    <div key={apt._id} className="dash-list-item">
                      <div className="dash-list-avatar avatar-cyan">
                        {apt.patientId?.name ? getInitials(apt.patientId.name) : '?'}
                      </div>
                      <div className="dash-list-content">
                        <div className="dash-list-title">{apt.patientId?.name || 'Unknown Patient'}</div>
                        <div className="dash-list-meta">
                          {new Date(apt.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {apt.assessmentId && (
                            <> • {apt.assessmentId.predictedCondition}</>
                          )}
                        </div>
                      </div>
                      <div className="dash-list-actions">
                        {apt.assessmentId && (
                          <span className={`badge-urgency-${apt.assessmentId.urgency}`}>
                            {apt.assessmentId.urgency}
                          </span>
                        )}
                        {apt.status === 'pending' && (
                          <button
                            onClick={() => updateStatus(apt._id, 'confirmed')}
                            className="dash-btn dash-btn-primary"
                          >
                            Confirm
                          </button>
                        )}
                        {(apt.status === 'pending' || apt.status === 'confirmed') && (
                          <Link href={`/consultation/${apt._id}`} className="dash-btn dash-btn-success">
                            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                            Video Call
                          </Link>
                        )}
                        <span className={`status-pill status-${apt.status}`}>
                          {apt.status}
                          {apt.isPendingSync && ' (Offline)'}
                        </span>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>

        {/* All Appointments Table */}
        <div className="dashboard-section">
          <div className="dashboard-panel">
            <div className="panel-header">
              <div className="panel-header-left">
                <div className="panel-header-icon" style={{ background: 'rgba(168, 85, 247, 0.08)' }}>
                  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#c084fc" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                </div>
                <div>
                  <div className="panel-title">All Appointments</div>
                  <div className="panel-subtitle">{appointments.length} total</div>
                </div>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="spinner"></div>
                </div>
              ) : appointments.length === 0 ? (
                <div className="dash-empty-state">
                  <div className="dash-empty-icon">
                    <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} style={{ color: 'var(--text-muted)' }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="dash-empty-title">No appointments yet</div>
                  <div className="dash-empty-desc">Appointments will appear here</div>
                </div>
              ) : (
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Date & Time</th>
                      <th>Condition</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.slice(0, 10).map((apt) => (
                      <tr key={apt._id}>
                        <td>
                          <div className="table-cell-user">
                            <div className="table-cell-avatar">
                              {apt.patientId?.name ? getInitials(apt.patientId.name) : '?'}
                            </div>
                            <span className="table-cell-name">{apt.patientId?.name || 'Unknown'}</span>
                          </div>
                        </td>
                        <td>
                          {new Date(apt.scheduledAt).toLocaleDateString()}{' '}
                          {new Date(apt.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td>
                          {apt.assessmentId?.predictedCondition || (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td>
                          <span className={`status-pill status-${apt.status}`}>
                            {apt.status}
                            {apt.isPendingSync && ' (Offline)'}
                          </span>
                        </td>
                        <td>
                          <Link href={`/consultation/${apt._id}`} className="dash-btn dash-btn-primary">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
