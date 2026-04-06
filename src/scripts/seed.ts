/**
 * Database Seed Script
 * 
 * Populates the database with fake doctors and a test patient.
 * Run with: npx ts-node src/scripts/seed.ts
 * Or: npm run seed
 */

import * as dotenv from 'dotenv';
import * as path from 'path';

// Load .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ruralcare';

// Fake doctor data
const fakeDoctors = [
  {
    name: 'Dr. Aisha Sharma',
    email: 'aisha.sharma@ruralcare.com',
    password: 'doctor123',
    role: 'doctor',
    specialization: 'General Physician',
    phone: '+91 98765 43210',
  },
  {
    name: 'Dr. Rajesh Kumar',
    email: 'rajesh.kumar@ruralcare.com',
    password: 'doctor123',
    role: 'doctor',
    specialization: 'Dermatologist',
    phone: '+91 98765 43211',
  },
  {
    name: 'Dr. Priya Patel',
    email: 'priya.patel@ruralcare.com',
    password: 'doctor123',
    role: 'doctor',
    specialization: 'Cardiologist',
    phone: '+91 98765 43212',
  },
  {
    name: 'Dr. Vikram Singh',
    email: 'vikram.singh@ruralcare.com',
    password: 'doctor123',
    role: 'doctor',
    specialization: 'Neurologist',
    phone: '+91 98765 43213',
  },
  {
    name: 'Dr. Neha Gupta',
    email: 'neha.gupta@ruralcare.com',
    password: 'doctor123',
    role: 'doctor',
    specialization: 'Pulmonologist',
    phone: '+91 98765 43214',
  },
  {
    name: 'Dr. Suresh Reddy',
    email: 'suresh.reddy@ruralcare.com',
    password: 'doctor123',
    role: 'doctor',
    specialization: 'Gastroenterologist',
    phone: '+91 98765 43215',
  },
  {
    name: 'Dr. Anita Desai',
    email: 'anita.desai@ruralcare.com',
    password: 'doctor123',
    role: 'doctor',
    specialization: 'Orthopedic',
    phone: '+91 98765 43216',
  },
  {
    name: 'Dr. Mohammed Khan',
    email: 'mohammed.khan@ruralcare.com',
    password: 'doctor123',
    role: 'doctor',
    specialization: 'Urologist',
    phone: '+91 98765 43217',
  },
  {
    name: 'Dr. Lakshmi Iyer',
    email: 'lakshmi.iyer@ruralcare.com',
    password: 'doctor123',
    role: 'doctor',
    specialization: 'Endocrinologist',
    phone: '+91 98765 43218',
  },
  {
    name: 'Dr. Arjun Mehta',
    email: 'arjun.mehta@ruralcare.com',
    password: 'doctor123',
    role: 'doctor',
    specialization: 'General Physician',
    phone: '+91 98765 43219',
  },
];

// Test patient data
const testPatient = {
  name: 'Test Patient',
  email: 'patient@test.com',
  password: 'patient123',
  role: 'patient',
  phone: '+91 99999 99999',
};

// User Schema (simplified for seeding)
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['patient', 'doctor'], default: 'patient' },
  specialization: { type: String },
  phone: { type: String },
  avatar: { type: String },
}, { timestamps: true });

async function seed() {
  console.log('🌱 Starting database seed...\n');

  try {
    // Connect to MongoDB
    console.log('📡 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get or create User model
    const User = mongoose.models.User || mongoose.model('User', UserSchema);

    // Clear existing users (optional - comment out if you don't want to reset)
    console.log('🗑️  Clearing existing users...');
    await User.deleteMany({});
    console.log('✅ Cleared existing users\n');

    // Hash passwords and create doctors
    console.log('👨‍⚕️ Creating doctors...');
    for (const doctor of fakeDoctors) {
      const hashedPassword = await bcrypt.hash(doctor.password, 12);
      const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=06b6d4&color=fff`;
      
      await User.create({
        ...doctor,
        password: hashedPassword,
        avatar,
      });
      console.log(`   ✓ Created: ${doctor.name} (${doctor.specialization})`);
    }

    // Create test patient
    console.log('\n👤 Creating test patient...');
    const hashedPatientPassword = await bcrypt.hash(testPatient.password, 12);
    const patientAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(testPatient.name)}&background=10b981&color=fff`;
    
    await User.create({
      ...testPatient,
      password: hashedPatientPassword,
      avatar: patientAvatar,
    });
    console.log(`   ✓ Created: ${testPatient.name}`);

    console.log('\n' + '='.repeat(50));
    console.log('✅ DATABASE SEEDED SUCCESSFULLY!');
    console.log('='.repeat(50));
    console.log('\n📋 Test Credentials:');
    console.log('\n   Patient Login:');
    console.log('   Email:    patient@test.com');
    console.log('   Password: patient123');
    console.log('\n   Doctor Login (any doctor):');
    console.log('   Email:    aisha.sharma@ruralcare.com');
    console.log('   Password: doctor123');
    console.log('\n🚀 You can now login to the app!\n');

  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('📴 Disconnected from MongoDB');
  }
}

// Run seed
seed();
