'use client';

import { useEffect } from 'react';
import { initializeSyncManager, cleanupSyncManager } from '@/lib/sync';

/**
 * Offline Manager Component
 * 
 * Handles offline/online capabilities:
 * 1. Initializes the SyncManager to listen for connectivity changes
 * 2. Triggers auto-sync when back online
 * 3. Detects slow connections and enables data-saver / low-bandwidth mode
 * 
 * ACADEMIC EXPLANATION:
 * The Network Information API provides real-time network quality data.
 * By reading navigator.connection.effectiveType we can detect 2G/3G
 * connections common in rural areas and automatically reduce the app's
 * resource usage by disabling animations and heavy visual effects via
 * a [data-save-data] CSS attribute on the <html> element.
 */
export default function OfflineManager() {
  useEffect(() => {
    // Initialize sync manager (listeners for online/offline)
    initializeSyncManager();

    // Detect slow connections and enable low-bandwidth mode
    enableLowBandwidthMode();

    // Cleanup on unmount
    return () => {
      cleanupSyncManager();
    };
  }, []);

  return null; // Logic only component
}

/**
 * Enable low-bandwidth mode based on network quality.
 * 
 * Sets [data-save-data] on <html> when:
 * - effectiveType is 'slow-2g' or '2g'
 * - The browser's Data Saver / Save-Data header is active
 * - The device is offline
 * 
 * This attribute triggers CSS rules that disable animations,
 * backdrop-filter, and other GPU-heavy effects.
 */
function enableLowBandwidthMode() {
  if (typeof window === 'undefined') return;

  // @ts-expect-error - Network Information API not fully typed
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;

  const updateMode = () => {
    const html = document.documentElement;

    const isSlow = connection && (
      connection.effectiveType === 'slow-2g' ||
      connection.effectiveType === '2g' ||
      connection.saveData === true
    );

    const isOffline = !navigator.onLine;

    if (isSlow || isOffline) {
      html.setAttribute('data-save-data', 'true');
    } else {
      html.removeAttribute('data-save-data');
    }
  };

  // Run on load
  updateMode();

  // Listen for network changes
  if (connection) {
    connection.addEventListener('change', updateMode);
  }
  window.addEventListener('online', updateMode);
  window.addEventListener('offline', updateMode);

  // Cache the current page for offline use after it loads
  cacheCurrentPage();
}

/**
 * Proactively cache the current page in the Service Worker.
 * This ensures that pages the user has visited are available offline.
 */
function cacheCurrentPage() {
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'CACHE_URLS',
      urls: [window.location.pathname],
    });
  }
}
