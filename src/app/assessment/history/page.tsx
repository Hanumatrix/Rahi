'use client';

/**
 * Assessment History Page
 * 
 * Shows all past symptom assessments for the logged-in user.
 */

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { getAllAssessments as getLocalAssessments } from '@/lib/indexeddb';

interface Assessment {
  _id?: string;
  id?: string;
  symptomText: string;
  predictedCondition: string;
  confidence: number;
  urgency: 'low' | 'medium' | 'high';
  recommendedDoctorType: string;
  aiExplanation: string;
  createdAt: string;
  synced?: boolean;
}

export default function AssessmentHistoryPage() {
  const { user, isLoading } = useAuth();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchAssessments();
    }
  }, [user]);

  const fetchAssessments = async () => {
    try {
      // Get local assessments from IndexedDB first (works offline)
      let localAssessments: Assessment[] = [];
      try {
        const local = await getLocalAssessments();
        localAssessments = local.map((a) => ({
          ...a,
          _id: a.id, // Use local ID as _id for consistency
        }));
      } catch (e) {
        console.log('Could not load local assessments:', e);
      }

      // Try to get remote assessments if online
      let remoteAssessments: Assessment[] = [];
      if (navigator.onLine) {
        try {
          const res = await fetch('/api/assessments?limit=50');
          if (res.ok) {
            const data = await res.json();
            remoteAssessments = data.data || [];
          }
        } catch (error) {
          console.error('Error fetching remote assessments:', error);
        }
      }

      // Merge: remote assessments + local unsynced ones
      const syncedIds = new Set(remoteAssessments.map((a) => a._id));
      const unsyncedLocal = localAssessments.filter(
        (a) => !a.synced && !syncedIds.has(a._id)
      );

      // Combine and sort by date (newest first)
      const allAssessments = [...remoteAssessments, ...unsyncedLocal].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setAssessments(allAssessments);
    } catch (error) {
      console.error('Error fetching assessments:', error);
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner !w-10 !h-10"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="app-header">
        <div className="app-header-inner">
          <Link href={user?.role === 'doctor' ? '/dashboard/doctor' : '/dashboard/patient'} className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs">
              RC
            </div>
            <span className="font-semibold text-white">Rahi</span>
          </Link>
          
          <nav className="flex items-center gap-6">
            <Link href="/assessment" className="text-sm text-gray-400 hover:text-white transition text-xs font-medium tracking-wide uppercase">
              New Assessment
            </Link>
            <Link href="/dashboard" className="text-sm text-gray-400 hover:text-white transition text-xs font-medium tracking-wide uppercase">
              Dashboard
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 pt-8">
        {/* Title */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            Assessment <span className="gradient-text">History</span>
          </h1>
          <p className="text-gray-400">
            View all your past symptom assessments
          </p>
        </div>

        {!user ? (
          <div className="glass-card p-12 text-center">
            <div className="text-5xl mb-4">🔒</div>
            <h3 className="text-xl font-semibold mb-2">Login Required</h3>
            <p className="text-gray-400 mb-6">Please login to view your assessment history</p>
            <Link href="/login" className="btn-primary">
              Login
            </Link>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-12">
            <div className="spinner !w-10 !h-10"></div>
          </div>
        ) : assessments.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <div className="text-5xl mb-4">📋</div>
            <h3 className="text-xl font-semibold mb-2">No Assessments Yet</h3>
            <p className="text-gray-400 mb-6">
              Start your first symptom assessment to see your health history
            </p>
            <Link href="/assessment" className="btn-primary">
              🩺 Start Assessment
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {assessments.map((assessment) => (
              <div
                key={assessment._id || assessment.id}
                className="glass-card p-6 hover:border-cyan-500/30 transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">
                        {assessment.predictedCondition}
                      </h3>
                      <span className={`badge-urgency-${assessment.urgency}`}>
                        {assessment.urgency}
                      </span>
                      {assessment.synced === false && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                          Offline
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-400 line-clamp-2 mb-2">
                      {assessment.symptomText}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>👨‍⚕️ {assessment.recommendedDoctorType}</span>
                      <span>📊 {Math.round(assessment.confidence * 100)}% confidence</span>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-sm text-gray-400">
                      {new Date(assessment.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(assessment.createdAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
                
                {/* Expandable explanation */}
                <details className="mt-4">
                  <summary className="text-sm text-cyan-400 cursor-pointer hover:text-cyan-300">
                    View AI Explanation
                  </summary>
                  <p className="mt-2 text-sm text-gray-400 p-4 rounded-lg bg-white/5">
                    {assessment.aiExplanation}
                  </p>
                </details>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        {assessments.length > 0 && (
          <div className="mt-8 text-center">
            <Link href="/assessment" className="btn-primary">
              🩺 New Assessment
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
