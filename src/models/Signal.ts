/**
 * Signal Model
 * 
 * Stores WebRTC signaling data (SDP offers/answers, ICE candidates)
 * for the teleconsultation video call system.
 * 
 * Uses a TTL index to auto-expire signals after 5 minutes,
 * keeping the collection clean without manual cleanup.
 */

import mongoose, { Schema, Document, Model } from 'mongoose';

export type SignalType = 'offer' | 'answer' | 'ice-candidate';

export interface ISignal {
  appointmentId: mongoose.Types.ObjectId;
  fromRole: 'patient' | 'doctor';
  toRole: 'patient' | 'doctor';
  type: SignalType;
  data: Record<string, unknown>;
  consumed: boolean;
  createdAt: Date;
}

export interface ISignalDocument extends ISignal, Document {}

export interface ISignalModel extends Model<ISignalDocument> {}

const SignalSchema = new Schema<ISignalDocument>(
  {
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
    },
    fromRole: {
      type: String,
      enum: ['patient', 'doctor'],
      required: true,
    },
    toRole: {
      type: String,
      enum: ['patient', 'doctor'],
      required: true,
    },
    type: {
      type: String,
      enum: ['offer', 'answer', 'ice-candidate'],
      required: true,
    },
    data: {
      type: Schema.Types.Mixed,
      required: true,
    },
    consumed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// TTL index: auto-delete signals after 5 minutes
SignalSchema.index({ createdAt: 1 }, { expireAfterSeconds: 300 });

// Index for efficient polling queries
SignalSchema.index({ appointmentId: 1, toRole: 1, consumed: 1 });

const Signal =
  (mongoose.models.Signal as ISignalModel) ||
  mongoose.model<ISignalDocument, ISignalModel>('Signal', SignalSchema);

export default Signal;
