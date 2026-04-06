'use client';

/**
 * Offline Indicator Component
 * 
 * Shows network quality badge and offline/syncing banners.
 * 
 * ACADEMIC EXPLANATION:
 * Uses the Network Information API (navigator.connection) to detect
 * connection quality in real time. This is critical for rural areas
 * where connectivity fluctuates between 2G, 3G, and offline.
 * 
 * Features:
 * - Floating network quality badge (always visible)
 * - Offline warning banner
 * - Sync progress banner
 * - Pending sync floating indicator
 */

import { useState, useEffect } from 'react';
import { useOnlineStatus, useNetworkQuality } from '@/hooks/useOnlineStatus';

/**
 * Get network quality label and color from effectiveType
 */
function getNetworkBadge(isOnline: boolean, networkInfo: ReturnType<typeof useNetworkQuality>) {
  if (!isOnline) {
    return { label: 'Offline', color: '#ef4444', icon: '📡', bg: 'rgba(239,68,68,0.15)', pulse: true };
  }

  if (!networkInfo) {
    return { label: 'Online', color: '#22c55e', icon: '🌐', bg: 'rgba(34,197,94,0.15)', pulse: false };
  }

  switch (networkInfo.effectiveType) {
    case 'slow-2g':
    case '2g':
      return { label: '2G · Very Slow', color: '#ef4444', icon: '📶', bg: 'rgba(239,68,68,0.15)', pulse: true };
    case '3g':
      return { label: '3G · Slow', color: '#f59e0b', icon: '📶', bg: 'rgba(245,158,11,0.15)', pulse: false };
    case '4g':
      return { label: '4G · Good', color: '#22c55e', icon: '📶', bg: 'rgba(34,197,94,0.15)', pulse: false };
    default:
      return { label: 'Online', color: '#22c55e', icon: '🌐', bg: 'rgba(34,197,94,0.15)', pulse: false };
  }
}

export default function OfflineIndicator() {
  const { isOnline, syncStatus, pendingSync } = useOnlineStatus();
  const networkInfo = useNetworkQuality();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  // Render nothing on the server / during hydration to avoid mismatch
  if (!mounted) return null;

  const badge = getNetworkBadge(isOnline, networkInfo);
  const isSlow = !isOnline || networkInfo?.effectiveType === '2g' || networkInfo?.effectiveType === 'slow-2g' || networkInfo?.effectiveType === '3g';

  return (
    <>
      {/* Network Quality Badge — always visible */}
      <div
        className="network-quality-badge"
        style={{
          position: 'fixed',
          bottom: pendingSync > 0 ? '5rem' : '1rem',
          left: '1rem',
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.5rem 0.75rem',
          borderRadius: '9999px',
          background: badge.bg,
          border: `1px solid ${badge.color}33`,
          backdropFilter: 'blur(8px)',
          fontSize: '0.75rem',
          fontWeight: 600,
          color: badge.color,
          transition: 'all 0.3s ease',
        }}
      >
        <span style={{
          display: 'inline-block',
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: badge.color,
          animation: badge.pulse ? 'pulse 2s infinite' : 'none',
        }} />
        <span>{badge.icon} {badge.label}</span>
        {networkInfo && networkInfo.downlink > 0 && isOnline && (
          <span style={{ opacity: 0.7, fontSize: '0.65rem' }}>
            {networkInfo.downlink.toFixed(1)} Mbps
          </span>
        )}
        {networkInfo?.saveData && (
          <span style={{ 
            fontSize: '0.6rem', 
            padding: '1px 6px', 
            borderRadius: '4px',
            background: 'rgba(245,158,11,0.2)', 
            color: '#f59e0b' 
          }}>
            DATA SAVER
          </span>
        )}
      </div>

      {/* Offline Banner */}
      {!isOnline && (
        <div className="offline-banner">
          <div className="flex items-center justify-center gap-2">
            <span className="animate-pulse">📡</span>
            <span>You&apos;re offline — AI symptom check still works! Other changes will sync when you&apos;re back online.</span>
          </div>
        </div>
      )}

      {/* Slow Connection Banner */}
      {isOnline && isSlow && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          padding: '0.4rem 1rem',
          textAlign: 'center',
          fontSize: '0.8rem',
          fontWeight: 500,
          zIndex: 50,
          background: 'rgba(245,158,11,0.9)',
          color: '#fff',
          backdropFilter: 'blur(4px)',
        }}>
          ⚡ Slow connection detected — app is in low-bandwidth mode
        </div>
      )}

      {/* Syncing Banner */}
      {isOnline && syncStatus?.isSyncing && (
        <div className="fixed top-0 left-0 right-0 py-2 px-4 text-center text-sm font-medium z-50 bg-primary-500/90 text-white backdrop-blur-sm">
          <div className="flex items-center justify-center gap-2">
            <span className="spinner !w-4 !h-4"></span>
            <span>Syncing offline data...</span>
          </div>
        </div>
      )}

      {/* Pending Sync Indicator (floating) */}
      {isOnline && pendingSync > 0 && !syncStatus?.isSyncing && (
        <div className="fixed bottom-4 right-4 z-40">
          <div className="glass-card px-4 py-3 flex items-center gap-3 animate-in">
            <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center">
              <span className="text-sm">{pendingSync}</span>
            </div>
            <div>
              <p className="text-sm font-medium">Pending sync</p>
              <p className="text-xs text-gray-400">
                {pendingSync} item{pendingSync > 1 ? 's' : ''} waiting
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
