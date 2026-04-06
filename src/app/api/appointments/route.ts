/**
 * Appointments API Routes
 * 
 * GET /api/appointments - Get user's appointments
 * POST /api/appointments - Create new appointment
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import connectToDatabase from '@/lib/mongodb';
import Appointment from '@/models/Appointment';
import User from '@/models/User';

// GET - Fetch user's appointments
export async function GET(request: NextRequest) {
  try {
    const { user, response } = await verifyAuth(request);
    if (response) return response;

    await connectToDatabase();

    const status = request.nextUrl.searchParams.get('status');
    const upcoming = request.nextUrl.searchParams.get('upcoming') === 'true';

    let appointments;

    if (upcoming) {
      // Get upcoming appointments
      appointments = await Appointment.findUpcoming(user!.id, user!.role);
    } else if (user!.role === 'doctor') {
      // Doctor sees their appointments
      appointments = await Appointment.findByDoctorId(user!.id);
    } else {
      // Patient sees their appointments
      appointments = await Appointment.findByPatientId(user!.id);
    }

    // Filter by status if provided
    if (status && appointments) {
      appointments = appointments.filter((a) => a.status === status);
    }

    return NextResponse.json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    console.error('Get appointments error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch appointments' },
      { status: 500 }
    );
  }
}

// POST - Create new appointment
export async function POST(request: NextRequest) {
  try {
    const { user, response } = await verifyAuth(request);
    if (response) return response;

    // Only patients can book appointments
    if (user!.role !== 'patient') {
      return NextResponse.json(
        { success: false, error: 'Only patients can book appointments' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      doctorId,
      assessmentId,
      scheduledAt,
      duration,
      reason,
      offlineId,
      syncedFromOffline,
    } = body;

    // Validate required fields
    if (!doctorId || !scheduledAt) {
      return NextResponse.json(
        { success: false, error: 'Doctor and scheduled time are required' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Check if doctor exists
    const doctor = await User.findById(doctorId);
    if (!doctor || doctor.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: 'Invalid doctor ID' },
        { status: 400 }
      );
    }

    // Check for duplicate (offline sync case)
    if (offlineId) {
      const existing = await Appointment.findOne({ offlineId });
      if (existing) {
        return NextResponse.json({
          success: true,
          data: existing,
          message: 'Appointment already exists',
        });
      }
    }

    // Create appointment
    const appointment = await Appointment.create({
      patientId: user!.id,
      doctorId,
      assessmentId,
      scheduledAt: new Date(scheduledAt),
      duration: duration || 30,
      status: 'pending',
      reason,
      offlineId,
      syncedFromOffline: syncedFromOffline || false,
    });

    // Populate doctor info for response
    await appointment.populate('doctorId', 'name specialization avatar');

    return NextResponse.json(
      {
        success: true,
        data: appointment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create appointment error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create appointment' },
      { status: 500 }
    );
  }
}
