/**
 * Appointment Model
 * 
 * Manages appointment bookings between patients and doctors.
 * 
 * FEATURES:
 * - Links patient and doctor users
 * - Can be associated with a symptom assessment
 * - Tracks appointment status (pending, confirmed, completed, cancelled)
 * - Supports offline booking with offlineId
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface IAppointment {
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  assessmentId?: mongoose.Types.ObjectId;
  scheduledAt: Date;
  duration: number; // in minutes
  status: AppointmentStatus;
  reason?: string;
  notes?: string;
  syncedFromOffline: boolean;
  offlineId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAppointmentDocument extends IAppointment, Document {}

export interface IAppointmentModel extends Model<IAppointmentDocument> {
  findByPatientId(patientId: string): Promise<IAppointmentDocument[]>;
  findByDoctorId(doctorId: string): Promise<IAppointmentDocument[]>;
  findUpcoming(userId: string, role: 'patient' | 'doctor'): Promise<IAppointmentDocument[]>;
}

const AppointmentSchema = new Schema<IAppointmentDocument>(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient ID is required'],
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Doctor ID is required'],
    },
    assessmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Assessment',
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Scheduled time is required'],
      validate: {
        validator: function (v: Date) {
          // Appointment must be in the future (with 5 minute buffer)
          return v > new Date(Date.now() - 5 * 60 * 1000);
        },
        message: 'Appointment must be scheduled for a future time',
      },
    },
    duration: {
      type: Number,
      default: 30,
      min: [15, 'Minimum appointment duration is 15 minutes'],
      max: [120, 'Maximum appointment duration is 120 minutes'],
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'confirmed', 'completed', 'cancelled'],
        message: 'Invalid appointment status',
      },
      default: 'pending',
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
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

// Static method: Find appointments by patient
AppointmentSchema.statics.findByPatientId = function (patientId: string) {
  return this.find({ patientId })
    .populate('doctorId', 'name specialization avatar')
    .populate('assessmentId', 'predictedCondition urgency')
    .sort({ scheduledAt: -1 })
    .exec();
};

// Static method: Find appointments by doctor
AppointmentSchema.statics.findByDoctorId = function (doctorId: string) {
  return this.find({ doctorId })
    .populate('patientId', 'name phone avatar')
    .populate('assessmentId', 'symptomText predictedCondition urgency')
    .sort({ scheduledAt: -1 })
    .exec();
};

// Static method: Find upcoming appointments
AppointmentSchema.statics.findUpcoming = function (
  userId: string,
  role: 'patient' | 'doctor'
) {
  const query =
    role === 'patient' ? { patientId: userId } : { doctorId: userId };

  return this.find({
    ...query,
    scheduledAt: { $gte: new Date() },
    status: { $in: ['pending', 'confirmed'] },
  })
    .populate(role === 'patient' ? 'doctorId' : 'patientId', 'name avatar')
    .sort({ scheduledAt: 1 })
    .limit(10)
    .exec();
};

// Indexes
AppointmentSchema.index({ patientId: 1, scheduledAt: -1 });
AppointmentSchema.index({ doctorId: 1, scheduledAt: -1 });
AppointmentSchema.index({ status: 1 });
AppointmentSchema.index({ offlineId: 1 }, { sparse: true, unique: true });

// Prevent model recompilation
const Appointment =
  (mongoose.models.Appointment as IAppointmentModel) ||
  mongoose.model<IAppointmentDocument, IAppointmentModel>(
    'Appointment',
    AppointmentSchema
  );

export default Appointment;
