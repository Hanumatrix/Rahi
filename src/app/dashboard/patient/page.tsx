'use client';

/**
 * Patient Dashboard — Premium Redesign
 * 
 * Features:
 * - Sidebar navigation with SVG icons
 * - Animated greeting banner with mesh gradient
 * - Stat cards with gradient accent bars
 * - Quick action cards with hover effects
 * - Timeline-style assessment list
 * - Rich appointment cards
 * - Medical disclaimer
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import OfflineIndicator from '@/components/OfflineIndicator';
import { setCachedData, getCachedData, getAllAppointments as getLocalAppointments } from '@/lib/indexeddb';
import { subscribeSyncStatus } from '@/lib/sync';

interface Doctor {
  _id: string;
  name: string;
  email: string;
  specialization: string;
  avatar: string;
}

interface Assessment {
  _id: string;
  predictedCondition: string;
  urgency: string;
  createdAt: string;
}

interface Appointment {
  _id: string;
  doctorId: {
    name: string;
    specialization: string;
  };
  scheduledAt: string;
  status: string;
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

function relativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString();
}

export default function PatientDashboard() {
  const { user, isLoading, logout } = useAuth();
  const { isOnline, pendingSync } = useOnlineStatus();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [usingCachedData, setUsingCachedData] = useState(false);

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
      // Get local unsynced appointments
      let localAppointments: Appointment[] = [];
      const cachedDoctors = await getCachedData<Doctor[]>('cached_doctors') || [];

      try {
        const local = await getLocalAppointments();
        localAppointments = local.map((a: any) => {
          const doc = cachedDoctors.find(d => d._id === a.doctorId);
          return {
            _id: a.id,
            doctorId: { 
              name: doc?.name || 'Doctor', 
              specialization: doc?.specialization || 'Specialist' 
            },
            scheduledAt: a.scheduledAt,
            status: 'pending',
            isPendingSync: !a.synced
          };
        }) as unknown as Appointment[];
      } catch (e) {
        console.log('Error loading local appointments:', e);
      }

      if (navigator.onLine) {
        // Try network
        const assessRes = await fetch('/api/assessments?limit=5');
        if (assessRes.ok) {
          const data = await assessRes.json();
          const assessmentData = data.data || [];
          setAssessments(assessmentData);
          await setCachedData('dashboard_assessments', assessmentData, 24);
        }

        const appRes = await fetch('/api/appointments?upcoming=true');
        if (appRes.ok) {
          const data = await appRes.json();
          const remoteAppointments = data.data || [];
          
          // Merge: remote + local unsynced
          const syncedIds = new Set(remoteAppointments.map((a: any) => a._id));
          const unsyncedLocal = localAppointments.filter(
            (a) => a.isPendingSync && !syncedIds.has(a._id)
          );
          
          const combined = [...remoteAppointments, ...unsyncedLocal].sort(
            (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
          );
          
          setAppointments(combined);
          await setCachedData('dashboard_appointments', remoteAppointments, 24);
        }
        setUsingCachedData(false);
      } else {
        // Offline fallbacks
        const cachedAssessments = await getCachedData<Assessment[]>('dashboard_assessments') || [];
        const cachedAppointments = await getCachedData<Appointment[]>('dashboard_appointments') || [];
        
        setAssessments(cachedAssessments);
        
        // Merge cached with local unsynced
        const syncedIds = new Set(cachedAppointments.map((a: any) => a._id));
        const unsyncedLocal = localAppointments.filter(
          (a) => a.isPendingSync && !syncedIds.has(a._id)
        );
        const combined = [...cachedAppointments, ...unsyncedLocal].sort(
          (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
        );
        
        setAppointments(combined);
        setUsingCachedData(true);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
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

  const urgencyAvatarClass = (urgency: string) => {
    switch (urgency) {
      case 'high': return 'avatar-rose';
      case 'medium': return 'avatar-amber';
      default: return 'avatar-emerald';
    }
  };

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
        <Link href="/dashboard/patient" className="dashboard-sidebar-brand">
          <div className="brand-logo">RC</div>
          <span className="brand-name">Rahi</span>
        </Link>

        <nav className="dashboard-sidebar-nav">
          <div className="sidebar-section-label">Main</div>
          
          <Link href="/dashboard/patient" className="sidebar-nav-item active" onClick={() => setSidebarOpen(false)}>
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Dashboard
          </Link>

          <Link href="/assessment" className="sidebar-nav-item" onClick={() => setSidebarOpen(false)}>
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Symptom Check
          </Link>

          <Link href="/appointments" className="sidebar-nav-item" onClick={() => setSidebarOpen(false)}>
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Appointments
            {appointments.length > 0 && (
              <span className="nav-badge">{appointments.length}</span>
            )}
          </Link>

          <Link href="/assessment/history" className="sidebar-nav-item" onClick={() => setSidebarOpen(false)}>
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Health History
          </Link>

          <div className="sidebar-section-label">Account</div>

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
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role">Patient • {isOnline ? '🟢 Online' : '🔴 Offline'}</div>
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
              {getGreeting()}, <span className="gradient-text">{user?.name?.split(' ')[0]}</span>!
            </h1>
            <p className="greeting-subtitle">
              Here&apos;s your health overview. How are you feeling today?
            </p>
            <div className="greeting-actions">
              <Link href="/assessment" className="btn-primary">
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                New Assessment
              </Link>
              <Link href="/appointments" className="btn-secondary">
                Book Appointment
              </Link>
            </div>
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
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="stat-value">{assessments.length}</div>
            <div className="stat-label">Assessments</div>
          </div>

          <div className="dash-stat-card accent-purple">
            <div className="stat-icon">
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="stat-value">{appointments.length}</div>
            <div className="stat-label">Upcoming Appointments</div>
          </div>

          <div className="dash-stat-card accent-emerald">
            <div className="stat-icon">
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="stat-value">{pendingSync > 0 ? pendingSync : '✓'}</div>
            <div className="stat-label">{pendingSync > 0 ? 'Pending Sync' : 'All Synced'}</div>
          </div>

          <div className="dash-stat-card accent-amber">
            <div className="stat-icon">
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <div className="stat-value">Good</div>
            <div className="stat-label">Health Score</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions-grid">
          <Link href="/assessment" className="quick-action-card">
            <div className="action-icon" style={{ background: 'rgba(6, 182, 212, 0.1)', color: '#22d3ee' }}>
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <span className="action-title">AI Symptom Check</span>
            <span className="action-desc">Get instant health guidance</span>
          </Link>

          <Link href="/appointments" className="quick-action-card">
            <div className="action-icon" style={{ background: 'rgba(168, 85, 247, 0.1)', color: '#c084fc' }}>
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <span className="action-title">Book Appointment</span>
            <span className="action-desc">Schedule a consultation</span>
          </Link>

          <Link href="/assessment/history" className="quick-action-card">
            <div className="action-icon" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#34d399' }}>
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="action-title">Health History</span>
            <span className="action-desc">View past records</span>
          </Link>

          <Link href="/emergency" className="quick-action-card">
            <div className="action-icon" style={{ background: 'rgba(244, 63, 94, 0.1)', color: '#fb7185' }}>
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <span className="action-title">Emergency</span>
            <span className="action-desc">Get urgent help now</span>
          </Link>
        </div>

        {/* Main content grid */}
        <div className="grid lg:grid-cols-2 gap-6 px-8 pb-2">
          {/* Recent Assessments */}
          <div className="dashboard-section" style={{ padding: 0 }}>
            <div className="dashboard-panel">
              <div className="panel-header">
                <div className="panel-header-left">
                  <div className="panel-header-icon" style={{ background: 'rgba(6, 182, 212, 0.08)' }}>
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#22d3ee" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <div>
                    <div className="panel-title">Recent Assessments</div>
                    <div className="panel-subtitle">{assessments.length} total assessments</div>
                  </div>
                </div>
                <Link href="/assessment/history" className="panel-action">View All</Link>
              </div>

              <div className="panel-body">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <div className="spinner"></div>
                  </div>
                ) : assessments.length === 0 ? (
                  <div className="dash-empty-state">
                    <div className="dash-empty-icon">
                      <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} style={{ color: 'var(--text-muted)' }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div className="dash-empty-title">No assessments yet</div>
                    <div className="dash-empty-desc">Start your first AI symptom check</div>
                    <Link href="/assessment" className="dash-btn dash-btn-primary">
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                      New Assessment
                    </Link>
                  </div>
                ) : (
                  <>
                    {assessments.map((assessment) => (
                      <div key={assessment._id} className="dash-list-item">
                        <div className={`dash-list-avatar ${urgencyAvatarClass(assessment.urgency)}`}>
                          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div className="dash-list-content">
                          <div className="dash-list-title">{assessment.predictedCondition}</div>
                          <div className="dash-list-meta">{relativeDate(assessment.createdAt)}</div>
                        </div>
                        <div className="dash-list-actions">
                          <span className={`badge-urgency-${assessment.urgency}`}>
                            {assessment.urgency}
                          </span>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Upcoming Appointments */}
          <div className="dashboard-section" style={{ padding: 0 }}>
            <div className="dashboard-panel">
              <div className="panel-header">
                <div className="panel-header-left">
                  <div className="panel-header-icon" style={{ background: 'rgba(168, 85, 247, 0.08)' }}>
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#c084fc" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <div className="panel-title">Upcoming Appointments</div>
                    <div className="panel-subtitle">{appointments.length} scheduled</div>
                  </div>
                </div>
                <Link href="/appointments" className="panel-action">View All</Link>
              </div>

              <div className="panel-body">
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
                    <div className="dash-empty-title">No upcoming appointments</div>
                    <div className="dash-empty-desc">Book a consultation with a doctor</div>
                    <Link href="/appointments" className="dash-btn dash-btn-primary">
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                      Book Appointment
                    </Link>
                  </div>
                ) : (
                  <>
                    {appointments.map((apt) => (
                      <div key={apt._id} className="dash-list-item">
                        <div className="dash-list-avatar avatar-purple">
                          {apt.doctorId?.name ? getInitials(apt.doctorId.name) : '?'}
                        </div>
                        <div className="dash-list-content">
                          <div className="dash-list-title">Dr. {apt.doctorId?.name || 'Unknown'}</div>
                          <div className="dash-list-meta">
                            {apt.doctorId?.specialization} • {new Date(apt.scheduledAt).toLocaleDateString()} at{' '}
                            {new Date(apt.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                        <div className="dash-list-actions">
                          {apt.status === 'confirmed' && (
                            <Link href={`/consultation/${apt._id}`} className="dash-btn dash-btn-success">
                              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                              </svg>
                              Join
                            </Link>
                          )}
                          <span className={`status-pill status-${apt.status}`}>
                            {apt.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Medical Disclaimer */}
        <div className="dash-disclaimer">
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ flexShrink: 0, marginTop: '1px' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <span>
            Rahi provides AI-based health guidance only. Always consult a
            qualified healthcare professional for medical advice, diagnosis, or treatment.
          </span>
        </div>
      </main>
    </div>
  );
}
