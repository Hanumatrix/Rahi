/**
 * IndexedDB Helper for Offline Storage
 * 
 * This module provides a wrapper around IndexedDB using the 'idb' library.
 * It manages offline storage for assessments and appointments.
 * 
 * ACADEMIC EXPLANATION:
 * IndexedDB is a browser-based NoSQL database that allows storing
 * structured data on the client side. Unlike localStorage, IndexedDB:
 * - Handles larger amounts of data
 * - Supports complex data types
 * - Uses asynchronous API (non-blocking)
 * - Works with Service Workers for offline sync
 * 
 * STORES:
 * 1. assessments - Symptom assessments (pending sync)
 * 2. appointments - Appointment bookings (pending sync)
 * 3. syncQueue - Items queued for synchronization
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { v4 as uuidv4 } from 'uuid';

// Database schema definition
interface RuralCareDB extends DBSchema {
  assessments: {
    key: string;
    value: {
      id: string;
      symptomText: string;
      selectedSymptoms: string[];
      predictedCondition: string;
      confidence: number;
      urgency: 'low' | 'medium' | 'high';
      recommendedDoctorType: string;
      aiExplanation: string;
      topSymptomMatches: string[];
      synced: boolean;
      createdAt: string;
    };
    indexes: {
      'by-synced': number;
      'by-date': string;
    };
  };
  appointments: {
    key: string;
    value: {
      id: string;
      doctorId: string;
      assessmentId?: string;
      scheduledAt: string;
      reason?: string;
      synced: boolean;
      createdAt: string;
    };
    indexes: {
      'by-synced': number;
      'by-date': string;
    };
  };
  syncQueue: {
    key: string;
    value: {
      id: string;
      type: 'assessment' | 'appointment' | 'appointment_status' | 'message';
      data: unknown;
      retryCount: number;
      lastError?: string;
      createdAt: string;
    };
    indexes: {
      'by-type': string;
    };
  };
  cachedData: {
    key: string;
    value: {
      key: string;
      data: unknown;
      expiresAt: string;
    };
  };
}

// Database instance
let db: IDBPDatabase<RuralCareDB> | null = null;
const DB_NAME = 'ruralcare-db';
const DB_VERSION = 1;

/**
 * Initialize and get the database instance
 */
export async function getDatabase(): Promise<IDBPDatabase<RuralCareDB>> {
  if (db) return db;

  db = await openDB<RuralCareDB>(DB_NAME, DB_VERSION, {
    upgrade(database) {
      // Create assessments store
      if (!database.objectStoreNames.contains('assessments')) {
        const assessmentStore = database.createObjectStore('assessments', {
          keyPath: 'id',
        });
        assessmentStore.createIndex('by-synced', 'synced');
        assessmentStore.createIndex('by-date', 'createdAt');
      }

      // Create appointments store
      if (!database.objectStoreNames.contains('appointments')) {
        const appointmentStore = database.createObjectStore('appointments', {
          keyPath: 'id',
        });
        appointmentStore.createIndex('by-synced', 'synced');
        appointmentStore.createIndex('by-date', 'createdAt');
      }

      // Create sync queue store
      if (!database.objectStoreNames.contains('syncQueue')) {
        const syncStore = database.createObjectStore('syncQueue', {
          keyPath: 'id',
        });
        syncStore.createIndex('by-type', 'type');
      }

      // Create cached data store
      if (!database.objectStoreNames.contains('cachedData')) {
        database.createObjectStore('cachedData', { keyPath: 'key' });
      }
    },
  });

  return db;
}

// ================================
// Assessment Operations
// ================================

/**
 * Save an assessment to IndexedDB
 */
export async function saveAssessmentOffline(assessment: {
  symptomText: string;
  selectedSymptoms: string[];
  predictedCondition: string;
  confidence: number;
  urgency: 'low' | 'medium' | 'high';
  recommendedDoctorType: string;
  aiExplanation: string;
  topSymptomMatches: string[];
}): Promise<string> {
  const database = await getDatabase();
  
  const id = uuidv4();
  const record = {
    id,
    ...assessment,
    synced: false,
    createdAt: new Date().toISOString(),
  };
  
  await database.put('assessments', record);
  
  // Also add to sync queue
  await addToSyncQueue('assessment', record);
  
  return id;
}

/**
 * Get all assessments from IndexedDB
 */
export async function getAllAssessments(): Promise<RuralCareDB['assessments']['value'][]> {
  const database = await getDatabase();
  return database.getAllFromIndex('assessments', 'by-date');
}

/**
 * Get unsynced assessments
 */
export async function getUnsyncedAssessments(): Promise<RuralCareDB['assessments']['value'][]> {
  const database = await getDatabase();
  // Note: IndexedDB doesn't have a direct way to query by boolean
  // So we get all and filter
  const all = await database.getAll('assessments');
  return all.filter((a) => !a.synced);
}

/**
 * Mark assessment as synced
 */
export async function markAssessmentSynced(id: string): Promise<void> {
  const database = await getDatabase();
  const assessment = await database.get('assessments', id);
  
  if (assessment) {
    assessment.synced = true;
    await database.put('assessments', assessment);
  }
}

// ================================
// Appointment Operations
// ================================

/**
 * Save an appointment to IndexedDB
 */
export async function saveAppointmentOffline(appointment: {
  doctorId: string;
  assessmentId?: string;
  scheduledAt: string;
  reason?: string;
}): Promise<string> {
  const database = await getDatabase();
  
  const id = uuidv4();
  const record = {
    id,
    ...appointment,
    synced: false,
    createdAt: new Date().toISOString(),
  };
  
  await database.put('appointments', record);
  
  // Also add to sync queue
  await addToSyncQueue('appointment', record);
  
  return id;
}

/**
 * Get all appointments from IndexedDB
 */
export async function getAllAppointments(): Promise<RuralCareDB['appointments']['value'][]> {
  const database = await getDatabase();
  return database.getAllFromIndex('appointments', 'by-date');
}

/**
 * Get unsynced appointments
 */
export async function getUnsyncedAppointments(): Promise<RuralCareDB['appointments']['value'][]> {
  const database = await getDatabase();
  const all = await database.getAll('appointments');
  return all.filter((a) => !a.synced);
}

/**
 * Mark appointment as synced
 */
export async function markAppointmentSynced(id: string): Promise<void> {
  const database = await getDatabase();
  const appointment = await database.get('appointments', id);
  
  if (appointment) {
    appointment.synced = true;
    await database.put('appointments', appointment);
  }
}

// ================================
// Sync Queue Operations
// ================================

/**
 * Add item to sync queue
 */
export async function addToSyncQueue(
  type: 'assessment' | 'appointment' | 'appointment_status' | 'message',
  data: unknown
): Promise<string> {
  const database = await getDatabase();
  
  const id = uuidv4();
  await database.put('syncQueue', {
    id,
    type,
    data,
    retryCount: 0,
    createdAt: new Date().toISOString(),
  });
  
  return id;
}

/**
 * Queue an appointment status update for offline sync
 */
export async function queueAppointmentStatusUpdate(
  appointmentId: string,
  status: string
): Promise<string> {
  return addToSyncQueue('appointment_status', {
    appointmentId,
    status,
    updatedAt: new Date().toISOString(),
  });
}


/**
 * Get all items in sync queue
 */
export async function getSyncQueue(): Promise<RuralCareDB['syncQueue']['value'][]> {
  const database = await getDatabase();
  return database.getAll('syncQueue');
}

/**
 * Get sync queue by type
 */
export async function getSyncQueueByType(
  type: 'assessment' | 'appointment' | 'appointment_status' | 'message'
): Promise<RuralCareDB['syncQueue']['value'][]> {
  const database = await getDatabase();
  return database.getAllFromIndex('syncQueue', 'by-type', type);
}

/**
 * Remove item from sync queue
 */
export async function removeFromSyncQueue(id: string): Promise<void> {
  const database = await getDatabase();
  await database.delete('syncQueue', id);
}

/**
 * Update sync queue item (e.g., increment retry count)
 */
export async function updateSyncQueueItem(
  id: string,
  updates: { retryCount?: number; lastError?: string }
): Promise<void> {
  const database = await getDatabase();
  const item = await database.get('syncQueue', id);
  
  if (item) {
    await database.put('syncQueue', { ...item, ...updates });
  }
}

/**
 * Get count of pending sync items
 */
export async function getPendingSyncCount(): Promise<number> {
  const database = await getDatabase();
  const queue = await database.getAll('syncQueue');
  return queue.length;
}

// ================================
// Cache Operations
// ================================

/**
 * Set cached data with expiry
 */
export async function setCachedData(
  key: string,
  data: unknown,
  expiryHours: number = 24
): Promise<void> {
  const database = await getDatabase();
  
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + expiryHours);
  
  await database.put('cachedData', {
    key,
    data,
    expiresAt: expiresAt.toISOString(),
  });
}

/**
 * Get cached data (returns null if expired)
 */
export async function getCachedData<T>(key: string): Promise<T | null> {
  const database = await getDatabase();
  const cached = await database.get('cachedData', key);
  
  if (!cached) return null;
  
  // Check if expired
  if (new Date(cached.expiresAt) < new Date()) {
    await database.delete('cachedData', key);
    return null;
  }
  
  return cached.data as T;
}

/**
 * Clear all cached data
 */
export async function clearCache(): Promise<void> {
  const database = await getDatabase();
  await database.clear('cachedData');
}

// ================================
// Database Utilities
// ================================

/**
 * Clear all data (for logout or reset)
 */
export async function clearAllData(): Promise<void> {
  const database = await getDatabase();
  await Promise.all([
    database.clear('assessments'),
    database.clear('appointments'),
    database.clear('syncQueue'),
    database.clear('cachedData'),
  ]);
}

/**
 * Get database storage estimate
 */
export async function getStorageEstimate(): Promise<{
  usage: number;
  quota: number;
  usagePercent: number;
}> {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    const estimate = await navigator.storage.estimate();
    const usage = estimate.usage || 0;
    const quota = estimate.quota || 0;
    
    return {
      usage,
      quota,
      usagePercent: quota > 0 ? (usage / quota) * 100 : 0,
    };
  }
  
  return { usage: 0, quota: 0, usagePercent: 0 };
}
