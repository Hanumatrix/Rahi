/**
 * Symptom Assessment Model
 * 
 * Stores AI-generated symptom assessments for patients.
 * 
 * KEY FEATURES:
 * - Stores symptom text and selected symptoms
 * - Records AI prediction with confidence score
 * - Tracks urgency level and recommended doctor type
 * - Supports offline sync with offlineId for deduplication
 * 
 * ACADEMIC EXPLANATION:
 * This model demonstrates how to store ML predictions in a database.
 * The 'aiExplanation' field provides explainability - a key requirement
 * for medical AI systems to build trust with users.
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export type UrgencyLevel = 'low' | 'medium' | 'high';

export interface IAssessment {
  userId: mongoose.Types.ObjectId;
  symptomText: string;
  selectedSymptoms?: string[];
  predictedCondition: string;
  confidence: number;
  urgency: UrgencyLevel;
  recommendedDoctorType: string;
  aiExplanation: string;
  topSymptomMatches: string[];
  syncedFromOffline: boolean;
  offlineId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAssessmentDocument extends IAssessment, Document {}

export interface IAssessmentModel extends Model<IAssessmentDocument> {
  findByUserId(
    userId: string,
    limit?: number
  ): Promise<IAssessmentDocument[]>;
  findByOfflineId(offlineId: string): Promise<IAssessmentDocument | null>;
}

const AssessmentSchema = new Schema<IAssessmentDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    symptomText: {
      type: String,
      required: [true, 'Symptom text is required'],
      trim: true,
      maxlength: [2000, 'Symptom text cannot exceed 2000 characters'],
    },
    selectedSymptoms: {
      type: [String],
      default: [],
    },
    predictedCondition: {
      type: String,
      required: [true, 'Predicted condition is required'],
      trim: true,
    },
    confidence: {
      type: Number,
      required: [true, 'Confidence score is required'],
      min: [0, 'Confidence must be between 0 and 1'],
      max: [1, 'Confidence must be between 0 and 1'],
    },
    urgency: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high'],
        message: 'Urgency must be low, medium, or high',
      },
      required: [true, 'Urgency level is required'],
    },
    recommendedDoctorType: {
      type: String,
      required: [true, 'Recommended doctor type is required'],
      trim: true,
    },
    aiExplanation: {
      type: String,
      required: [true, 'AI explanation is required'],
      maxlength: [1000, 'AI explanation cannot exceed 1000 characters'],
    },
    topSymptomMatches: {
      type: [String],
      default: [],
    },
    syncedFromOffline: {
      type: Boolean,
      default: false,
    },
    offlineId: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Static method: Find assessments by user ID
AssessmentSchema.statics.findByUserId = function (
  userId: string,
  limit: number = 10
) {
  return this.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .exec();
};

// Static method: Find by offline ID (for deduplication during sync)
AssessmentSchema.statics.findByOfflineId = function (offlineId: string) {
  return this.findOne({ offlineId });
};

// Indexes
AssessmentSchema.index({ userId: 1, createdAt: -1 });
AssessmentSchema.index({ offlineId: 1 }, { sparse: true, unique: true });
AssessmentSchema.index({ urgency: 1 });

// Prevent model recompilation
const Assessment =
  (mongoose.models.Assessment as IAssessmentModel) ||
  mongoose.model<IAssessmentDocument, IAssessmentModel>(
    'Assessment',
    AssessmentSchema
  );

export default Assessment;
