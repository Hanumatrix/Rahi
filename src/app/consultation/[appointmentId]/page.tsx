'use client';

/**
 * Consultation Room Page
 * 
 * Full teleconsultation experience:
 * - Video call panel (left on desktop, top on mobile)
 * - Chat + notes panel (right on desktop, bottom on mobile)
 * - Doctor: diagnosis/prescription inputs + "End Consultation" button
 * - Patient: read-only view of notes
 */

import { useEffect, useState, useCallback, use } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import OfflineIndicator from '@/components/OfflineIndicator';
import VideoCall from '@/components/VideoCall';

interface ConsultationData {
  consultation: {
    _id: string;
    messages: Array<{
      senderId: string;
      senderName: string;
      senderRole: 'patient' | 'doctor';
      text: string;
      timestamp: string;
    }>;
    diagnosis?: string;
    prescription?: string;
    doctorNotes?: string;
    isCompleted: boolean;
    completedAt?: string;
  };
  appointment: {
    _id: string;
    scheduledAt: string;
    status: string;
    reason?: string;
    patient: { _id: string; name: string; avatar: string; email: string };
    doctor: { _id: string; name: string; avatar: string; specialization: string; email: string };
  };
}

export default function ConsultationPage({ params }: { params: Promise<{ appointmentId: string }> }) {
  const { appointmentId } = use(params);
  const { user, isLoading } = useAuth();
  const [data, setData] = useState<ConsultationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState('');
  const [completing, setCompleting] = useState(false);
  const [sending, setSending] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/consultations/${appointmentId}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
        if (json.data.consultation.diagnosis) setDiagnosis(json.data.consultation.diagnosis);
        if (json.data.consultation.prescription) setPrescription(json.data.consultation.prescription);
      } else {
        const json = await res.json();
        setError(json.error || 'Failed to load consultation');
      }
    } catch {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    if (user) fetchData();
  }, [user, fetchData]);

  // Poll for new messages
  useEffect(() => {
    if (!data || data.consultation.isCompleted) return;
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [data, fetchData]);

  const sendMessage = async () => {
    if (!messageText.trim() || sending) return;
    setSending(true);

    try {
      const res = await fetch(`/api/consultations/${appointmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: messageText.trim() }),
      });

      if (res.ok) {
        setMessageText('');
        fetchData();
      }
    } catch {
      console.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const saveDiagnosis = async () => {
    try {
      await fetch(`/api/consultations/${appointmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diagnosis, prescription }),
      });
    } catch {
      console.error('Failed to save diagnosis');
    }
  };

  const completeConsultation = async () => {
    if (!confirm('Are you sure you want to complete this consultation?')) return;
    setCompleting(true);

    try {
      const res = await fetch(`/api/consultations/${appointmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diagnosis, prescription, isCompleted: true }),
      });

      if (res.ok) {
        fetchData();
        setShowVideoCall(false);
      }
    } catch {
      console.error('Failed to complete consultation');
    } finally {
      setCompleting(false);
    }
  };

  if (isLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="spinner !w-10 !h-10 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading consultation...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-card-static p-8 text-center max-w-md">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold mb-2">Error</h2>
          <p className="text-gray-400 mb-4">{error}</p>
          <Link href="/dashboard" className="btn-primary">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!data || !user) return null;

  const { consultation, appointment } = data;
  const isDoctor = user.role === 'doctor';
  const remoteName = isDoctor
    ? appointment.patient.name
    : `Dr. ${appointment.doctor.name}`;

  return (
    <div className="min-h-screen flex flex-col">
      <OfflineIndicator />

      {/* Header */}
      <header className="app-header">
        <div className="app-header-inner">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs">
              RC
            </div>
            <span className="font-semibold text-white">Rahi</span>
          </Link>

          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/8 border border-emerald-500/15">
            <span className="text-xs">📹</span>
            <span className="text-xs text-emerald-400 font-medium">Consultation Room</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-300">{user.name}</span>
            <Link
              href="/dashboard"
              className="text-xs text-gray-500 hover:text-white transition px-2.5 py-1 rounded-md border border-white/8 hover:border-white/15"
            >
              Exit
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row">

        {/* Left Panel — Video Call */}
        <div className="lg:w-3/5 flex flex-col">
          {showVideoCall ? (
            <VideoCall
              appointmentId={appointmentId}
              role={user.role}
              remoteName={remoteName}
              onCallEnd={() => setShowVideoCall(false)}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="text-center max-w-md">
                {consultation.isCompleted ? (
                  <>
                    <div className="text-6xl mb-4">✅</div>
                    <h2 className="text-2xl font-bold mb-2">Consultation Complete</h2>
                    <p className="text-gray-400 mb-6">
                      This consultation has been completed.
                      {consultation.completedAt && (
                        <span> on {new Date(consultation.completedAt).toLocaleDateString()}</span>
                      )}
                    </p>
                    <Link href="/dashboard" className="btn-primary">
                      Back to Dashboard
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center text-5xl mx-auto mb-6 pulse-glow">
                      📹
                    </div>
                    <h2 className="text-2xl font-bold mb-2">
                      {isDoctor ? 'Start Video Call' : 'Join Video Call'}
                    </h2>
                    <p className="text-gray-400 mb-2">
                      Consultation with <span className="text-white font-medium">{remoteName}</span>
                    </p>
                    {appointment.reason && (
                      <p className="text-sm text-gray-500 mb-6">
                        Reason: {appointment.reason}
                      </p>
                    )}
                    <button
                      onClick={() => setShowVideoCall(true)}
                      className="btn-primary text-lg px-8 py-3"
                    >
                      {isDoctor ? '📹 Start Call' : '📹 Join Call'}
                    </button>

                    <div className="mt-6 p-4 rounded-xl bg-white/5 text-left">
                      <h4 className="text-sm font-medium mb-2 text-gray-300">Before you start:</h4>
                      <ul className="text-xs text-gray-400 space-y-1">
                        <li>✓ Allow camera and microphone access</li>
                        <li>✓ Use a well-lit, quiet environment</li>
                        <li>✓ Stable internet connection recommended</li>
                        <li>✓ Audio-only mode available for low bandwidth</li>
                      </ul>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel — Chat & Notes */}
        <div className="lg:w-2/5 border-t lg:border-t-0 lg:border-l border-white/5 flex flex-col bg-black/20">
          {/* Panel Tabs Header */}
          <div className="p-4 border-b border-white/5">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-sm">
                  {isDoctor ? '👤' : '👨‍⚕️'}
                </div>
                <div>
                  <p className="text-sm font-medium">{remoteName}</p>
                  <p className="text-xs text-gray-500">
                    {isDoctor ? 'Patient' : appointment.doctor.specialization}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[40vh] lg:max-h-none">
            {consultation.messages.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-sm">
                <p>No messages yet</p>
                <p className="text-xs mt-1">Send a message to start the chat</p>
              </div>
            ) : (
              consultation.messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.senderRole === user.role ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                      msg.senderRole === user.role
                        ? 'bg-primary-500/20 text-white rounded-br-md'
                        : 'bg-white/5 text-gray-200 rounded-bl-md'
                    }`}
                  >
                    <p className="text-xs font-medium text-gray-400 mb-1">
                      {msg.senderName}
                    </p>
                    <p className="text-sm">{msg.text}</p>
                    <p className="text-xs text-gray-500 mt-1 text-right">
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Message Input */}
          {!consultation.isCompleted && (
            <div className="p-4 border-t border-white/5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message..."
                  className="glass-input text-sm"
                />
                <button
                  onClick={sendMessage}
                  disabled={!messageText.trim() || sending}
                  className="btn-primary px-4 py-2 text-sm shrink-0"
                >
                  Send
                </button>
              </div>
            </div>
          )}

          {/* Doctor Controls — Diagnosis & Prescription */}
          {isDoctor && !consultation.isCompleted && (
            <div className="p-4 border-t border-white/5 space-y-3">
              <h4 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <span>📋</span> Clinical Notes
              </h4>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Diagnosis</label>
                <textarea
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  onBlur={saveDiagnosis}
                  placeholder="Enter diagnosis..."
                  rows={2}
                  className="glass-input text-sm resize-none"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Prescription</label>
                <textarea
                  value={prescription}
                  onChange={(e) => setPrescription(e.target.value)}
                  onBlur={saveDiagnosis}
                  placeholder="Enter prescription..."
                  rows={2}
                  className="glass-input text-sm resize-none"
                />
              </div>
              <button
                onClick={completeConsultation}
                disabled={completing}
                className="w-full py-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 text-sm font-medium hover:bg-emerald-500/30 transition disabled:opacity-50"
              >
                {completing ? 'Completing...' : '✅ Complete Consultation'}
              </button>
            </div>
          )}

          {/* Completed — Show Diagnosis */}
          {consultation.isCompleted && consultation.diagnosis && (
            <div className="p-4 border-t border-white/5 space-y-3">
              <h4 className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
                <span>✅</span> Consultation Summary
              </h4>
              {consultation.diagnosis && (
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Diagnosis</label>
                  <p className="text-sm p-3 rounded-xl bg-white/5">{consultation.diagnosis}</p>
                </div>
              )}
              {consultation.prescription && (
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Prescription</label>
                  <p className="text-sm p-3 rounded-xl bg-white/5">{consultation.prescription}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
