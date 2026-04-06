'use client';

/**
 * useOnlineStatus Hook
 * 
 * Provides real-time online/offline status detection.
 * Updates immediately when connection status changes.
 */

import { useState, useEffect, useCallback } from 'react';
import { getSyncStatus, subscribeSyncStatus, type SyncStatus } from '@/lib/sync';

export interface OnlineStatusResult {
  isOnline: boolean;
  syncStatus: SyncStatus | null;
  pendingSync: number;
  lastSyncAt: Date | null;
}

export function useOnlineStatus(): OnlineStatusResult {
  const [isOnline, setIsOnline] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);

  // Initialize with current status
  useEffect(() => {
    // Set initial online status
    setIsOnline(navigator.onLine);
    
    // Get initial sync status
    setSyncStatus(getSyncStatus());

    // Online/offline event handlers
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Subscribe to sync status changes
    const unsubscribe = subscribeSyncStatus((status) => {
      setSyncStatus(status);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribe();
    };
  }, []);

  return {
    isOnline,
    syncStatus,
    pendingSync: syncStatus?.pendingItems || 0,
    lastSyncAt: syncStatus?.lastSyncAt || null,
  };
}

/**
 * useNetworkQuality Hook
 * 
 * Provides information about network quality (if available).
 * Falls back to basic online/offline if Network Information API isn't supported.
 */
export function useNetworkQuality() {
  const [networkInfo, setNetworkInfo] = useState<{
    type: string;
    effectiveType: string;
    downlink: number;
    rtt: number;
    saveData: boolean;
  } | null>(null);

  useEffect(() => {
    // @ts-expect-error - Network Information API not fully typed
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;

    if (!connection) {
      return;
    }

    const updateNetworkInfo = () => {
      setNetworkInfo({
        type: connection.type || 'unknown',
        effectiveType: connection.effectiveType || 'unknown',
        downlink: connection.downlink || 0,
        rtt: connection.rtt || 0,
        saveData: connection.saveData || false,
      });
    };

    updateNetworkInfo();
    connection.addEventListener('change', updateNetworkInfo);

    return () => {
      connection.removeEventListener('change', updateNetworkInfo);
    };
  }, []);

  return networkInfo;
}

export default useOnlineStatus;
