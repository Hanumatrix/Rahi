/**
 * Individual Appointment API Route
 * 
 * PATCH /api/appointments/[id] - Update appointment status
 * GET   /api/appointments/[id] - Get single appointment
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import connectToDatabase from '@/lib/mongodb';
import Appointment from '@/models/Appointment';

/**
 * GET /api/appointments/[id]
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, response } = await verifyAuth(request);
  if (response) return response;

  try {
    await connectToDatabase();
    const { id } = await params;

    const appointment = await Appointment.findById(id)
      .populate('patientId', 'name avatar email')
      .populate('doctorId', 'name avatar specialization email');

    if (!appointment) {
      return NextResponse.json(
        { success: false, error: 'Appointment not found' },
        { status: 404 }
      );
    }

    // Verify the user is part of this appointment
    const isDoctor = appointment.doctorId._id.toString() === user!.id;
    const isPatient = appointment.patientId._id.toString() === user!.id;
    if (!isDoctor && !isPatient) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      );
    }

    return NextResponse.json({ success: true, data: appointment });
  } catch (error) {
    console.error('Get appointment error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch appointment' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/appointments/[id]
 * Update appointment (status, reschedule, etc.)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, response } = await verifyAuth(request);
  if (response) return response;

  try {
    await connectToDatabase();
    const { id } = await params;
    const body = await request.json();

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return NextResponse.json(
        { success: false, error: 'Appointment not found' },
        { status: 404 }
      );
    }

    // Verify the user is part of this appointment
    const isDoctor = appointment.doctorId.toString() === user!.id;
    const isPatient = appointment.patientId.toString() === user!.id;
    if (!isDoctor && !isPatient) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Update allowed fields
    if (body.status) {
      // Doctors can confirm/complete, patients can cancel
      const allowedTransitions: Record<string, string[]> = {
        pending: ['confirmed', 'cancelled'],
        confirmed: ['completed', 'cancelled'],
      };

      const currentStatus = appointment.status;
      const allowed = allowedTransitions[currentStatus] || [];

      if (!allowed.includes(body.status)) {
        return NextResponse.json(
          { success: false, error: `Cannot change status from '${currentStatus}' to '${body.status}'` },
          { status: 400 }
        );
      }

      // Only doctors can confirm/complete
      if (['confirmed', 'completed'].includes(body.status) && !isDoctor) {
        return NextResponse.json(
          { success: false, error: 'Only doctors can confirm or complete appointments' },
          { status: 403 }
        );
      }

      appointment.status = body.status;
    }

    if (body.scheduledAt) {
      appointment.scheduledAt = new Date(body.scheduledAt);
    }

    if (body.reason !== undefined) {
      appointment.reason = body.reason;
    }

    await appointment.save();

    // Populate for response
    await appointment.populate('patientId', 'name avatar');
    await appointment.populate('doctorId', 'name specialization avatar');

    return NextResponse.json({ success: true, data: appointment });
  } catch (error) {
    console.error('Update appointment error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update appointment' },
      { status: 500 }
    );
  }
}
