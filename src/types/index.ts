/**
 * RuralCare - TypeScript Type Definitions
 * 
 * This file contains all shared types used throughout the application.
 * Centralizing types ensures consistency and makes the codebase easier to maintain.
 */

// ================================
// User Types
// ================================

export type UserRole = 'patient' | 'doctor';

export interface User {
  _id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  specialization?: string; // Only for doctors
  avatar?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface AuthUser extends Omit<User, '_id'> {
  id: string;
}

// ================================
// Symptom Assessment Types
// ================================

export type UrgencyLevel = 'low' | 'medium' | 'high';

export interface SymptomAssessment {
  _id: string;
  userId: string;
  symptomText: string;
  selectedSymptoms?: string[]; // If using checkbox selection
  predictedCondition: string;
  confidence: number; // 0-1 probability
  urgency: UrgencyLevel;
  recommendedDoctorType: string;
  aiExplanation: string; // Human-readable explanation of prediction
  syncedFromOffline: boolean;
  offlineId?: string; // UUID for deduplication during sync
  createdAt: Date;
}

export interface AssessmentInput {
  symptomText: string;
  selectedSymptoms?: string[];
}

export interface AIAnalysisResult {
  condition: string;
  confidence: number;
  urgency: UrgencyLevel;
  doctorType: string;
  explanation: string;
  topSymptomMatches: string[];
}

// ================================
// Appointment Types
// ================================

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Appointment {
  _id: string;
  patientId: string;
  doctorId: string;
  patient?: User; // Populated
  doctor?: User; // Populated
  assessmentId?: string;
  assessment?: SymptomAssessment; // Populated
  scheduledAt: Date;
  duration: number; // in minutes
  status: AppointmentStatus;
  reason?: string;
  notes?: string;
  syncedFromOffline: boolean;
  offlineId?: string;
  createdAt: Date;
}

export interface AppointmentInput {
  doctorId: string;
  assessmentId?: string;
  scheduledAt: Date;
  reason?: string;
}

// ================================
// Consultation Types
// ================================

export interface ChatMessage {
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  timestamp: Date;
}

export interface Consultation {
  _id: string;
  appointmentId: string;
  appointment?: Appointment; // Populated
  messages: ChatMessage[];
  diagnosis?: string;
  prescription?: string;
  doctorNotes?: string;
  isCompleted: boolean;
  completedAt?: Date;
  createdAt: Date;
}

// ================================
// Offline Sync Types
// ================================

export interface SyncQueueItem {
  id: string; // UUID
  type: 'assessment' | 'appointment' | 'message';
  data: unknown;
  createdAt: Date;
  retryCount: number;
  lastError?: string;
}

export interface SyncStatus {
  isOnline: boolean;
  pendingItems: number;
  lastSyncAt?: Date;
  isSyncing: boolean;
}

// ================================
// API Response Types
// ================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ================================
// Auth Types
// ================================

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupData extends LoginCredentials {
  name: string;
  role: UserRole;
  phone?: string;
  specialization?: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: AuthUser;
  error?: string;
}

// ================================
// AI Model Types (for exported model)
// ================================

export interface TFIDFVocabulary {
  [word: string]: number; // word -> index
}

export interface NaiveBayesModel {
  vocabulary: TFIDFVocabulary;
  idfWeights: number[];
  classLogPriors: { [className: string]: number };
  featureLogProbs: { [className: string]: number[] };
  classes: string[];
}

export interface DiseaseInfo {
  name: string;
  urgency: UrgencyLevel;
  recommendedDoctor: string;
  description: string;
}

export interface AIModelData {
  model: NaiveBayesModel;
  diseaseInfo: { [disease: string]: DiseaseInfo };
  commonSymptoms: string[];
  version: string;
  trainedAt: string;
}

// ================================
// Doctor Availability Types
// ================================

export interface TimeSlot {
  start: string; // HH:MM format
  end: string;
}

export interface DoctorAvailability {
  doctorId: string;
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  slots: TimeSlot[];
}

// ================================
// Dashboard Stats Types
// ================================

export interface PatientDashboardStats {
  totalAssessments: number;
  upcomingAppointments: number;
  completedConsultations: number;
  recentAssessments: SymptomAssessment[];
}

export interface DoctorDashboardStats {
  todayAppointments: number;
  pendingConsultations: number;
  totalPatients: number;
  recentAppointments: Appointment[];
}
