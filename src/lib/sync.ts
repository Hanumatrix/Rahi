/**
 * Sync Manager
 * 
 * Handles synchronization of offline data with the backend API
 * when internet connectivity is restored.
 * 
 * ACADEMIC EXPLANATION:
 * This module implements the "sync-on-reconnect" pattern for offline-first apps:
 * 
 * 1. When user is offline, data is stored in IndexedDB
 * 2. When online event fires, sync manager processes the queue
 * 3. Each item is sent to the backend API
 * 4. On success, item is removed from queue and marked as synced
 * 5. On failure, retry count is incremented
 * 
 * This ensures data is never lost and provides a seamless experience
 * for users in areas with intermittent connectivity.
 */

import {
  getSyncQueue,
  removeFromSyncQueue,
  updateSyncQueueItem,
  markAssessmentSynced,
  markAppointmentSynced,
  getPendingSyncCount,
} from './indexeddb';

// Maximum retry attempts before giving up
const MAX_RETRIES = 5;

// Sync status type
export interface SyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  pendingItems: number;
  lastSyncAt: Date | null;
  lastError: string | null;
}

// Current sync status
let syncStatus: SyncStatus = {
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  isSyncing: false,
  pendingItems: 0,
  lastSyncAt: null,
  lastError: null,
};

// Status change listeners
const statusListeners: Set<(status: SyncStatus) => void> = new Set();

/**
 * Subscribe to sync status changes
 */
export function subscribeSyncStatus(
  listener: (status: SyncStatus) => void
): () => void {
  statusListeners.add(listener);
  
  // Return unsubscribe function
  return () => {
    statusListeners.delete(listener);
  };
}

/**
 * Notify all listeners of status change
 */
function notifyStatusChange(): void {
  statusListeners.forEach((listener) => listener(syncStatus));
}

/**
 * Update sync status
 */
async function updateStatus(updates: Partial<SyncStatus>): Promise<void> {
  syncStatus = { ...syncStatus, ...updates };
  
  // Update pending count
  try {
    syncStatus.pendingItems = await getPendingSyncCount();
  } catch (e) {
    console.error('Error getting pending count:', e);
  }
  
  notifyStatusChange();
}

/**
 * Get current sync status
 */
export function getSyncStatus(): SyncStatus {
  return { ...syncStatus };
}

/**
 * Initialize the sync manager
 * Sets up online/offline event listeners
 */
export function initializeSyncManager(): void {
  if (typeof window === 'undefined') return;

  // Listen for online/offline events
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  // Set initial status
  updateStatus({ isOnline: navigator.onLine });

  // Listen for service worker messages
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);
  }

  console.log('🔄 Sync manager initialized');
}

/**
 * Clean up sync manager
 */
export function cleanupSyncManager(): void {
  if (typeof window === 'undefined') return;

  window.removeEventListener('online', handleOnline);
  window.removeEventListener('offline', handleOffline);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.removeEventListener('message', handleServiceWorkerMessage);
  }
}

/**
 * Handle coming online
 */
async function handleOnline(): Promise<void> {
  console.log('🌐 Back online - starting sync...');
  await updateStatus({ isOnline: true });
  
  // Trigger sync
  await syncAllPending();
}

/**
 * Handle going offline
 */
async function handleOffline(): Promise<void> {
  console.log('📴 Now offline');
  await updateStatus({ isOnline: false });
}

/**
 * Handle messages from service worker
 */
async function handleServiceWorkerMessage(event: MessageEvent): Promise<void> {
  const { type } = event.data;
  
  if (type === 'SYNC_ASSESSMENTS' || type === 'SYNC_APPOINTMENTS' || type === 'SYNC_STATUS') {
    console.log('📨 Received sync trigger from service worker');
    await syncAllPending();
  }
}

/**
 * Sync all pending items
 */
export async function syncAllPending(): Promise<{
  synced: number;
  failed: number;
}> {
  if (syncStatus.isSyncing) {
    console.log('⏳ Sync already in progress');
    return { synced: 0, failed: 0 };
  }

  if (!navigator.onLine) {
    console.log('📴 Cannot sync - offline');
    return { synced: 0, failed: 0 };
  }

  await updateStatus({ isSyncing: true, lastError: null });

  let synced = 0;
  let failed = 0;

  try {
    const queue = await getSyncQueue();
    console.log(`🔄 Syncing ${queue.length} items...`);

    for (const item of queue) {
      try {
        // Skip items that have exceeded max retries
        if (item.retryCount >= MAX_RETRIES) {
          console.log(`⚠️ Skipping item ${item.id} - max retries exceeded`);
          failed++;
          continue;
        }

        // Sync based on type
        let success = false;

        switch (item.type) {
          case 'assessment':
            success = await syncAssessment(item.data as Record<string, unknown>);
            break;
          case 'appointment':
            success = await syncAppointment(item.data as Record<string, unknown>);
            break;
          case 'appointment_status':
            success = await syncAppointmentStatus(item.data as { appointmentId: string; status: string });
            break;
          default:
            console.warn(`Unknown sync type: ${item.type}`);
        }

        if (success) {
          // Remove from queue
          await removeFromSyncQueue(item.id);
          synced++;
          console.log(`✅ Synced ${item.type} ${item.id}`);
        } else {
          // Increment retry count
          await updateSyncQueueItem(item.id, {
            retryCount: item.retryCount + 1,
            lastError: 'Sync failed',
          });
          failed++;
        }
      } catch (error) {
        console.error(`❌ Error syncing ${item.type}:`, error);
        await updateSyncQueueItem(item.id, {
          retryCount: item.retryCount + 1,
          lastError: error instanceof Error ? error.message : 'Unknown error',
        });
        failed++;
      }
    }

    await updateStatus({
      isSyncing: false,
      lastSyncAt: new Date(),
    });

    console.log(`🔄 Sync complete: ${synced} synced, ${failed} failed`);
  } catch (error) {
    console.error('❌ Sync error:', error);
    await updateStatus({
      isSyncing: false,
      lastError: error instanceof Error ? error.message : 'Sync failed',
    });
  }

  return { synced, failed };
}

/**
 * Sync a single assessment
 */
async function syncAssessment(data: Record<string, unknown>): Promise<boolean> {
  try {
    const response = await fetch('/api/assessments/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        offlineId: data.id,
        syncedFromOffline: true,
      }),
    });

    if (response.ok) {
      const result = await response.json();
      
      // Mark local assessment as synced
      if (data.id) {
        await markAssessmentSynced(data.id as string);
      }
      
      return result.success;
    }

    return false;
  } catch (error) {
    console.error('Assessment sync error:', error);
    return false;
  }
}

/**
 * Sync a single appointment
 */
async function syncAppointment(data: Record<string, unknown>): Promise<boolean> {
  try {
    const response = await fetch('/api/appointments/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        offlineId: data.id,
        syncedFromOffline: true,
      }),
    });

    if (response.ok) {
      const result = await response.json();
      
      // Mark local appointment as synced
      if (data.id) {
        await markAppointmentSynced(data.id as string);
      }
      
      return result.success;
    }

    return false;
  } catch (error) {
    console.error('Appointment sync error:', error);
    return false;
  }
}

/**
 * Sync an appointment status update
 */
async function syncAppointmentStatus(data: {
  appointmentId: string;
  status: string;
}): Promise<boolean> {
  try {
    const response = await fetch(`/api/appointments/${data.appointmentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: data.status }),
    });

    return response.ok;
  } catch (error) {
    console.error('Appointment status sync error:', error);
    return false;
  }
}

/**
 * Request background sync (if supported)
 */
export async function requestBackgroundSync(tag: string): Promise<boolean> {
  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    try {
      const registration = await navigator.serviceWorker.ready;
      // @ts-expect-error - SyncManager not fully typed
      await registration.sync.register(tag);
      console.log(`📤 Background sync registered: ${tag}`);
      return true;
    } catch (error) {
      console.error('Background sync registration failed:', error);
      return false;
    }
  }
  
  // Fallback: try immediate sync if online
  if (navigator.onLine) {
    syncAllPending();
    return true;
  }
  
  return false;
}
