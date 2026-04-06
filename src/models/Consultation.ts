/**
 * Consultation Model
 * 
 * Manages text-based consultations between patients and doctors.
 * 
 * FEATURES:
 * - Linked to an appointment
 * - Stores chat message history
 * - Doctor can add diagnosis and prescription
 * - Tracks completion status
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IChatMessage {
  senderId: mongoose.Types.ObjectId;
  senderName: string;
  senderRole: 'patient' | 'doctor';
  text: string;
  timestamp: Date;
}

export interface IConsultation {
  appointmentId: mongoose.Types.ObjectId;
  messages: IChatMessage[];
  diagnosis?: string;
  prescription?: string;
  doctorNotes?: string;
  isCompleted: boolean;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IConsultationDocument extends IConsultation, Document {
  addMessage(
    senderId: mongoose.Types.ObjectId,
    senderName: string,
    senderRole: 'patient' | 'doctor',
    text: string
  ): Promise<IConsultationDocument>;
}

export interface IConsultationModel extends Model<IConsultationDocument> {
  findByAppointmentId(appointmentId: string): Promise<IConsultationDocument | null>;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    senderId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    senderName: {
      type: String,
      required: true,
    },
    senderRole: {
      type: String,
      enum: ['patient', 'doctor'],
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const ConsultationSchema = new Schema<IConsultationDocument>(
  {
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Appointment',
      required: [true, 'Appointment ID is required'],
    },
    messages: {
      type: [ChatMessageSchema],
      default: [],
    },
    diagnosis: {
      type: String,
      trim: true,
      maxlength: [2000, 'Diagnosis cannot exceed 2000 characters'],
    },
    prescription: {
      type: String,
      trim: true,
      maxlength: [3000, 'Prescription cannot exceed 3000 characters'],
    },
    doctorNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Doctor notes cannot exceed 2000 characters'],
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Instance method: Add a new message
ConsultationSchema.methods.addMessage = async function (
  senderId: mongoose.Types.ObjectId,
  senderName: string,
  senderRole: 'patient' | 'doctor',
  text: string
): Promise<IConsultationDocument> {
  this.messages.push({
    senderId,
    senderName,
    senderRole,
    text,
    timestamp: new Date(),
  });
  return this.save();
};

// Static method: Find by appointment ID
ConsultationSchema.statics.findByAppointmentId = function (appointmentId: string) {
  return this.findOne({ appointmentId })
    .populate({
      path: 'appointmentId',
      populate: [
        { path: 'patientId', select: 'name avatar' },
        { path: 'doctorId', select: 'name avatar specialization' },
        { path: 'assessmentId', select: 'symptomText predictedCondition urgency' },
      ],
    })
    .exec();
};

// Pre-save: Set completedAt when isCompleted changes to true
ConsultationSchema.pre('save', function (next) {
  if (this.isModified('isCompleted') && this.isCompleted && !this.completedAt) {
    this.completedAt = new Date();
  }
  next();
});

// Indexes
ConsultationSchema.index({ appointmentId: 1 }, { unique: true });
ConsultationSchema.index({ isCompleted: 1 });

// Prevent model recompilation
const Consultation =
  (mongoose.models.Consultation as IConsultationModel) ||
  mongoose.model<IConsultationDocument, IConsultationModel>(
    'Consultation',
    ConsultationSchema
  );

export default Consultation;
