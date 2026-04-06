'use client';

/**
 * Appointments Page
 * 
 * Role-aware page:
 * - Patients: Shows list of available doctors and allows booking appointments.
 * - Doctors: Shows their incoming patient appointments with management actions.
 */

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import OfflineIndicator from '@/components/OfflineIndicator';
import { setCachedData, getCachedData, saveAppointmentOffline, queueAppointmentStatusUpdate, getAllAppointments as getLocalAppointments } from '@/lib/indexeddb';
import { requestBackgroundSync, subscribeSyncStatus } from '@/lib/sync';

interface Doctor {
  _id: string;
  name: string;
  email: string;
  specialization: string;
  avatar: string;
}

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
    specialization: string;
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

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}


function DoctorAppointmentsView({ user }: { user: any }) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    fetchAppointments();

    const unsubscribe = subscribeSyncStatus((status) => {
      if (status.isOnline && !status.isSyncing) {
        fetchAppointments();
      }
    });

    return () => unsubscribe();
  }, []);

  const fetchAppointments = async () => {
    try {
      if (navigator.onLine) {
        const res = await fetch('/api/appointments');
        if (res.ok) {
          const data = await res.json();
          const appointmentData = data.data || [];
          setAppointments(appointmentData);
          // Cache for offline
          await setCachedData('doctor_appointments', appointmentData, 24);
        }
      } else {
        // Offline: try cache
        const cached = await getCachedData<Appointment[]>('doctor_appointments');
        if (cached) {
          setAppointments(cached);
        }
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
      // Fallback to cache on error
      const cached = await getCachedData<Appointment[]>('doctor_appointments');
      if (cached) setAppointments(cached);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (appointmentId: string, status: string) => {
    // Optimistic UI update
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
        fetchAppointments();
      }
    } catch (error) {
      console.error('Error updating status:', error);
      // If network error, queue it
      await queueAppointmentStatusUpdate(appointmentId, status);
      await requestBackgroundSync('sync-status');
    }
  };

  const filtered = filterStatus === 'all'
    ? appointments
    : appointments.filter(a => a.status === filterStatus);

  const stats = {
    total: appointments.length,
    pending: appointments.filter(a => a.status === 'pending').length,
    confirmed: appointments.filter(a => a.status === 'confirmed').length,
    completed: appointments.filter(a => a.status === 'completed').length,
  };

  return (
    <>
      {/* Title */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">
          My <span className="gradient-text">Appointments</span>
        </h1>
        <p className="text-gray-400">
          Manage your patient appointments and consultations
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="glass-card p-4 text-center">
          <div className="text-2xl font-bold text-white">{stats.total}</div>
          <div className="text-xs text-gray-400 mt-1">Total</div>
        </div>
        <div className="glass-card p-4 text-center" style={{ borderColor: 'rgba(251,191,36,0.3)' }}>
          <div className="text-2xl font-bold text-amber-400">{stats.pending}</div>
          <div className="text-xs text-gray-400 mt-1">Pending</div>
        </div>
        <div className="glass-card p-4 text-center" style={{ borderColor: 'rgba(6,182,212,0.3)' }}>
          <div className="text-2xl font-bold text-cyan-400">{stats.confirmed}</div>
          <div className="text-xs text-gray-400 mt-1">Confirmed</div>
        </div>
        <div className="glass-card p-4 text-center" style={{ borderColor: 'rgba(34,197,94,0.3)' }}>
          <div className="text-2xl font-bold text-green-400">{stats.completed}</div>
          <div className="text-xs text-gray-400 mt-1">Completed</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-4 py-2 rounded-lg text-sm capitalize transition-all ${
              filterStatus === status
                ? 'bg-primary-500/20 border-primary-500 text-primary-400 border'
                : 'bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10'
            }`}
          >
            {status === 'all' ? 'All' : status}
          </button>
        ))}
      </div>

      {/* Appointments List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="spinner"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400 glass-card">
          <p className="text-4xl mb-2">📋</p>
          <p className="font-medium">No {filterStatus === 'all' ? '' : filterStatus} appointments</p>
          <p className="text-sm mt-1">Appointments from patients will appear here</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((apt) => (
            <div key={apt._id} className="glass-card p-5 hover:border-primary-500/30 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Patient Info */}
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-12 h-12 rounded-full bg-cyan-500/15 flex items-center justify-center text-sm font-bold text-cyan-400 flex-shrink-0">
                    {apt.patientId?.name ? getInitials(apt.patientId.name) : '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-white truncate">
                      {apt.patientId?.name || 'Unknown Patient'}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-400 mt-0.5">
                      <span className="flex items-center gap-1">
                        📅 {new Date(apt.scheduledAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                      <span className="flex items-center gap-1">
                        🕐 {new Date(apt.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    {apt.reason && (
                      <p className="text-sm text-gray-500 mt-1 truncate">
                        💬 {apt.reason}
                      </p>
                    )}
                    {apt.assessmentId && (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-400">Condition: {apt.assessmentId.predictedCondition}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          apt.assessmentId.urgency === 'high' ? 'bg-red-500/15 text-red-400' :
                          apt.assessmentId.urgency === 'medium' ? 'bg-amber-500/15 text-amber-400' :
                          'bg-green-500/15 text-green-400'
                        }`}>
                          {apt.assessmentId.urgency}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status & Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${
                    apt.status === 'pending' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' :
                    apt.status === 'confirmed' ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/20' :
                    apt.status === 'completed' ? 'bg-green-500/15 text-green-400 border border-green-500/20' :
                    'bg-red-500/15 text-red-400 border border-red-500/20'
                  }`}>
                    {apt.status}
                    {apt.isPendingSync && ' (Pending Sync)'}
                  </span>

                  {apt.status === 'pending' && (
                    <>
                      <button
                        onClick={() => updateStatus(apt._id, 'confirmed')}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500/25 transition-all"
                      >
                        ✓ Confirm
                      </button>
                      <button
                        onClick={() => updateStatus(apt._id, 'cancelled')}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/15 text-red-400 border border-red-500/20 hover:bg-red-500/25 transition-all"
                      >
                        ✕ Decline
                      </button>
                    </>
                  )}

                  {(apt.status === 'pending' || apt.status === 'confirmed') && (
                    <Link
                      href={`/consultation/${apt._id}`}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-green-500/15 text-green-400 border border-green-500/20 hover:bg-green-500/25 transition-all flex items-center gap-1"
                    >
                      🎥 Video Call
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/* ──────────────────────────────────────────────
   PATIENT VIEW — Book Appointment (original)
   ────────────────────────────────────────────── */
function PatientAppointmentsView({ user }: { user: any }) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [selectedSpec, setSelectedSpec] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');
  const [bookingReason, setBookingReason] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingOffline, setBookingOffline] = useState(false);
  const [usingCachedDoctors, setUsingCachedDoctors] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);

  useEffect(() => {
    fetchDoctors();
    fetchPatientAppointments();

    const unsubscribe = subscribeSyncStatus((status) => {
      if (status.isOnline && !status.isSyncing) {
        fetchPatientAppointments();
      }
    });

    return () => unsubscribe();
  }, [selectedSpec]);

  const fetchPatientAppointments = async () => {
    try {
      // Get local unsynced appointments first
      let localAppointments: Appointment[] = [];
      const cachedDoctors = await getCachedData<Doctor[]>('cached_doctors') || [];

      try {
        const local = await getLocalAppointments();
        localAppointments = local.map((a: any) => {
          const doc = cachedDoctors.find(d => d._id === a.doctorId);
          return {
            _id: a.id,
            doctorId: { 
              _id: a.doctorId,
              name: doc?.name || 'Doctor', 
              specialization: doc?.specialization || 'Specialist' 
            },
            scheduledAt: a.scheduledAt,
            status: 'pending',
            reason: a.reason,
            isPendingSync: !a.synced
          };
        }) as unknown as Appointment[];
      } catch (e) {
        console.log('Error loading local appointments:', e);
      }

      if (navigator.onLine) {
        const res = await fetch('/api/appointments?upcoming=true');
        if (res.ok) {
          const data = await res.json();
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
          await setCachedData('patient_appointments', remoteAppointments, 24);
        }
      } else {
        const cached = await getCachedData<Appointment[]>('patient_appointments') || [];
        // Merge cached with local unsynced
        const syncedIds = new Set(cached.map((a: any) => a._id));
        const unsyncedLocal = localAppointments.filter(
          (a) => a.isPendingSync && !syncedIds.has(a._id)
        );
        const combined = [...cached, ...unsyncedLocal].sort(
          (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
        );
        setAppointments(combined);
      }
    } catch (error) {
      console.error('Error fetching patient appointments:', error);
    } finally {
      setLoadingAppointments(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      setLoading(true); // Ensure loading is true when starting fetch
      const url = selectedSpec
        ? `/api/doctors?specialization=${encodeURIComponent(selectedSpec)}`
        : '/api/doctors';
      
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const doctorData = data.data?.doctors || [];
        const specData = data.data?.specializations || [];
        setDoctors(doctorData);
        if (!selectedSpec) {
          setSpecializations(specData);
        }
        // Cache for offline use
        await setCachedData('cached_doctors', doctorData, 48);
        await setCachedData('cached_specializations', specData, 48);
        setUsingCachedDoctors(false);
      }
    } catch (error) {
      console.error('Error fetching doctors, trying cache:', error);
      // Offline fallback — load from IndexedDB cache
      try {
        const cachedDoctors = await getCachedData<Doctor[]>('cached_doctors');
        const cachedSpecs = await getCachedData<string[]>('cached_specializations');
        if (cachedDoctors) {
          const filtered = selectedSpec
            ? cachedDoctors.filter(d => d.specialization === selectedSpec)
            : cachedDoctors;
          setDoctors(filtered);
          setUsingCachedDoctors(true);
        }
        if (cachedSpecs && !selectedSpec) {
          setSpecializations(cachedSpecs);
        }
      } catch (cacheError) {
        console.error('Cache fallback failed:', cacheError);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBook = async () => {
    if (!selectedDoctor || !bookingDate || !bookingTime) return;

    setIsBooking(true);
    try {
      const scheduledAt = new Date(`${bookingDate}T${bookingTime}`);

      if (!navigator.onLine) {
        // Offline: Queue in IndexedDB for later sync
        await saveAppointmentOffline({
          doctorId: selectedDoctor._id,
          scheduledAt: scheduledAt.toISOString(),
          reason: bookingReason,
        });
        // Request background sync when online
        await requestBackgroundSync('sync-appointments');
        setBookingSuccess(true);
        setBookingOffline(true);
        setSelectedDoctor(null);
        setBookingDate('');
        setBookingTime('');
        setBookingReason('');
        return;
      }

      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorId: selectedDoctor._id,
          scheduledAt: scheduledAt.toISOString(),
          reason: bookingReason,
        }),
      });

      if (res.ok) {
        setBookingSuccess(true);
        setBookingOffline(false);
        setSelectedDoctor(null);
        setBookingDate('');
        setBookingTime('');
        setBookingReason('');
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to book appointment');
      }
    } catch (error) {
      console.error('Booking error, saving offline:', error);
      // Network error during booking — save offline
      try {
        const scheduledAt = new Date(`${bookingDate}T${bookingTime}`);
        await saveAppointmentOffline({
          doctorId: selectedDoctor._id,
          scheduledAt: scheduledAt.toISOString(),
          reason: bookingReason,
        });
        await requestBackgroundSync('sync-appointments');
        setBookingSuccess(true);
        setBookingOffline(true);
        setSelectedDoctor(null);
        setBookingDate('');
        setBookingTime('');
        setBookingReason('');
      } catch (offlineError) {
        alert('Failed to save appointment. Please try again.');
      }
    } finally {
      setIsBooking(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <>
    <div className="mb-12">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <span>📅</span> My Upcoming <span className="gradient-text">Appointments</span>
        </h2>
        {appointments.length > 0 && <span className="text-xs text-gray-500">{appointments.length} total</span>}
      </div>

      {loadingAppointments ? (
        <div className="flex justify-center py-8">
          <div className="spinner"></div>
        </div>
      ) : appointments.length === 0 ? (
        <div className="glass-card p-8 text-center text-gray-400">
          <p className="text-3xl mb-2">🗓️</p>
          <p>No upcoming appointments found</p>
          <p className="text-sm mt-1">Book your first consultation below</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {appointments.map((apt) => (
            <div key={apt._id} className="glass-card p-4 hover:border-primary-500/30 transition-all border-l-4" style={{ borderLeftColor: apt.status === 'confirmed' ? '#22d3ee' : '#fbbf24' }}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white truncate">Dr. {apt.doctorId?.name}</h3>
                  <p className="text-xs text-primary-400 mb-2">{apt.doctorId?.specialization}</p>
                  
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <span>📅 {new Date(apt.scheduledAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span>🕐 {new Date(apt.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium capitalize ${
                    apt.status === 'confirmed' ? 'bg-cyan-500/15 text-cyan-400' : 'bg-amber-500/15 text-amber-400'
                  }`}>
                    {apt.status}
                    {apt.isPendingSync && ' (Offline)'}
                  </span>
                  {apt.status === 'confirmed' && (
                    <Link href={`/consultation/${apt._id}`} className="text-xs text-green-400 hover:underline">Join Call</Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>

    {/* Title */}
    <div className="text-center mb-8">
      <h1 className="text-3xl font-bold mb-2">
        Book a <span className="gradient-text">New Appointment</span>
      </h1>
      <p className="text-gray-400">
        Find a doctor and schedule a teleconsultation
      </p>
    </div>

      {bookingSuccess && (
        <div className="mb-8 p-6 rounded-xl bg-green-500/10 border border-green-500/20 text-center">
          <div className="text-4xl mb-2">✅</div>
          <h3 className="text-lg font-semibold text-green-400 mb-2">
            Appointment {bookingOffline ? 'Saved Offline' : 'Booked Successfully'}!
          </h3>
          <p className="text-sm text-gray-400 mb-4">
            {bookingOffline
              ? 'Your appointment has been saved and will be sent to the doctor when you\'re back online.'
              : 'You will receive a confirmation when the doctor accepts your appointment.'}
          </p>
          {bookingOffline && (
            <p className="text-xs text-amber-400 mb-4 flex items-center justify-center gap-1">
              📡 Will sync automatically when connected
            </p>
          )}
          <Link href="/dashboard/patient" className="btn-primary inline-block">
            Go to Dashboard
          </Link>
        </div>
      )}

      {/* Cached Data Indicator */}
      {usingCachedDoctors && (
        <div style={{
          marginBottom: '1rem',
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
          📦 Showing cached doctor list — will refresh when online
        </div>
      )}

      {/* Filter by Specialization */}
      <div className="mb-6">
        <label className="block text-sm font-medium mb-2">Filter by Specialization</label>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedSpec('')}
            className={`px-4 py-2 rounded-lg text-sm transition-all ${
              !selectedSpec
                ? 'bg-primary-500/20 border-primary-500 text-primary-400 border'
                : 'bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10'
            }`}
          >
            All
          </button>
          {specializations.map((spec) => (
            <button
              key={spec}
              onClick={() => setSelectedSpec(spec)}
              className={`px-4 py-2 rounded-lg text-sm transition-all ${
                selectedSpec === spec
                  ? 'bg-primary-500/20 border-primary-500 text-primary-400 border'
                  : 'bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10'
              }`}
            >
              {spec}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Doctors List */}
        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span>👨‍⚕️</span> Available Doctors
          </h2>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="spinner"></div>
            </div>
          ) : doctors.length === 0 ? (
            <div className="text-center py-12 text-gray-400 glass-card">
              <p className="text-4xl mb-2">🔍</p>
              <p>No doctors found for this specialization</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {doctors.map((doctor) => (
                <div
                  key={doctor._id}
                  className={`glass-card p-4 cursor-pointer transition-all ${
                    selectedDoctor?._id === doctor._id
                      ? 'border-primary-500'
                      : 'hover:border-primary-500/30'
                  }`}
                  onClick={() => setSelectedDoctor(doctor)}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-primary-500/20 flex items-center justify-center text-2xl">
                      👨‍⚕️
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">Dr. {doctor.name}</h3>
                      <p className="text-sm text-primary-400">{doctor.specialization}</p>
                    </div>
                    {selectedDoctor?._id === doctor._id && (
                      <span className="text-primary-400">✓</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Booking Form */}
        <div>
          <div className="glass-card p-6 sticky top-24">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <span>📅</span> Book Appointment
            </h2>

            {!user ? (
              <div className="text-center py-4">
                <p className="text-gray-400 mb-4">Please login to book an appointment</p>
                <Link href="/login" className="btn-primary inline-block">
                  Login
                </Link>
              </div>
            ) : !selectedDoctor ? (
              <p className="text-gray-400 text-center py-4">
                Select a doctor from the list to book an appointment
              </p>
            ) : (
              <div className="space-y-4">
                {/* Selected Doctor */}
                <div className="p-4 rounded-xl bg-primary-500/10 border border-primary-500/20">
                  <p className="text-sm text-gray-400">Selected Doctor</p>
                  <p className="font-semibold">Dr. {selectedDoctor.name}</p>
                  <p className="text-sm text-primary-400">{selectedDoctor.specialization}</p>
                </div>

                {/* Date */}
                <div>
                  <label className="block text-sm font-medium mb-2">Date</label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    min={today}
                    className="glass-input"
                  />
                </div>

                {/* Time */}
                <div>
                  <label className="block text-sm font-medium mb-2">Time</label>
                  <input
                    type="time"
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                    className="glass-input"
                  />
                </div>

                {/* Reason */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Reason <span className="text-gray-500">(optional)</span>
                  </label>
                  <textarea
                    value={bookingReason}
                    onChange={(e) => setBookingReason(e.target.value)}
                    placeholder="Brief description of your concern..."
                    className="glass-input min-h-[80px] resize-none"
                  />
                </div>

                {/* Book Button */}
                <button
                  onClick={handleBook}
                  disabled={isBooking || !bookingDate || !bookingTime}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  {isBooking ? (
                    <>
                      <span className="spinner"></span>
                      Booking...
                    </>
                  ) : (
                    <>
                      <span>📅</span>
                      Book Appointment
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/* ──────────────────────────────────────────────
   MAIN PAGE — routes to correct view by role
   ────────────────────────────────────────────── */
export default function AppointmentsPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  const isDoctor = user?.role === 'doctor';

  return (
    <div className="min-h-screen">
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

          <nav className="flex items-center gap-6">
            {!isDoctor && (
              <Link href="/assessment" className="text-sm text-gray-400 hover:text-white transition">
                Symptom Check
              </Link>
            )}
            <Link href={isDoctor ? '/dashboard/doctor' : '/dashboard/patient'} className="text-sm text-gray-400 hover:text-white transition">
              Dashboard
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 pt-8">
        {isDoctor ? (
          <DoctorAppointmentsView user={user} />
        ) : (
          <PatientAppointmentsView user={user} />
        )}
      </main>
    </div>
  );
}
