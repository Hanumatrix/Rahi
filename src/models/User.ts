/**
 * User Model
 * 
 * Defines the schema for users (Patients and Doctors) in the system.
 * 
 * FIELDS:
 * - email: Unique identifier for authentication
 * - password: Hashed using bcrypt
 * - name: Display name
 * - role: 'patient' or 'doctor'
 * - specialization: Doctor's medical specialty (only for doctors)
 * - phone: Contact number (optional)
 * - avatar: Profile picture URL (optional)
 * 
 * INDEXES:
 * - email: Unique index for fast lookups during authentication
 * - role: For filtering users by type
 */

import mongoose, { Schema, Document, Model } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser {
  email: string;
  password: string;
  name: string;
  role: 'patient' | 'doctor';
  specialization?: string;
  phone?: string;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface IUserModel extends Model<IUserDocument> {
  findByEmail(email: string): Promise<IUserDocument | null>;
}

const UserSchema = new Schema<IUserDocument>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please enter a valid email',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't return password by default
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    role: {
      type: String,
      enum: ['patient', 'doctor'],
      default: 'patient',
    },
    specialization: {
      type: String,
      trim: true,
      // Only required if role is 'doctor'
      validate: {
        validator: function (this: IUserDocument, v: string) {
          if (this.role === 'doctor' && !v) {
            return false;
          }
          return true;
        },
        message: 'Specialization is required for doctors',
      },
    },
    phone: {
      type: String,
      trim: true,
    },
    avatar: {
      type: String,
      default: function (this: IUserDocument) {
        // Generate default avatar URL using ui-avatars.com
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(this.name)}&background=06b6d4&color=fff`;
      },
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
  }
);

// Pre-save middleware: Hash password before saving
UserSchema.pre('save', async function (next) {
  // Only hash if password is modified
  if (!this.isModified('password')) {
    return next();
  }

  try {
    // Generate salt with 12 rounds
    const salt = await bcrypt.genSalt(12);
    // Hash the password
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Instance method: Compare password for login
UserSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Static method: Find user by email
UserSchema.statics.findByEmail = function (email: string) {
  return this.findOne({ email: email.toLowerCase() }).select('+password');
};

// Indexes for better query performance
UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ role: 1 });

// Prevent model recompilation in development (Next.js hot reload)
const User =
  (mongoose.models.User as IUserModel) ||
  mongoose.model<IUserDocument, IUserModel>('User', UserSchema);

export default User;
