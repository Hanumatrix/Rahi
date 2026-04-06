/**
 * Consultation Room API Route
 * 
 * Manages individual consultation sessions.
 * - GET:   Fetch consultation details
 * - PATCH: Update diagnosis/prescription, mark as complete
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import connectToDatabase from '@/lib/mongodb';
import Consultation from '@/models/Consultation';
import Appointment from '@/models/Appointment';

/**
 * GET /api/consultations/[id]
 * Fetch consultation by appointment ID (creates one if it doesn't exist)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, response: authResponse } = await verifyAuth(request);
  if (authResponse) return authResponse;

  try {
    await connectToDatabase();
    const { id: appointmentId } = await params;

    // Verify the appointment exists and belongs to this user
    const appointment = await Appointment.findById(appointmentId)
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

    // Find or create consultation
    let consultation = await Consultation.findOne({ appointmentId });
    if (!consultation) {
      consultation = await Consultation.create({
        appointmentId,
        messages: [],
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        consultation: {
          _id: consultation._id,
          messages: consultation.messages,
          diagnosis: consultation.diagnosis,
          prescription: consultation.prescription,
          doctorNotes: consultation.doctorNotes,
          isCompleted: consultation.isCompleted,
          completedAt: consultation.completedAt,
        },
        appointment: {
          _id: appointment._id,
          scheduledAt: appointment.scheduledAt,
          status: appointment.status,
          reason: appointment.reason,
          patient: appointment.patientId,
          doctor: appointment.doctorId,
        },
      },
    });
  } catch (error) {
    console.error('Consultation GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch consultation' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/consultations/[id]
 * Update consultation (diagnosis, prescription, completion, messages)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, response: authResponse } = await verifyAuth(request);
  if (authResponse) return authResponse;

  try {
    await connectToDatabase();
    const { id: appointmentId } = await params;
    const body = await request.json();

    // Verify ownership
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return NextResponse.json(
        { success: false, error: 'Appointment not found' },
        { status: 404 }
      );
    }

    const isDoctor = appointment.doctorId.toString() === user!.id;
    const isPatient = appointment.patientId.toString() === user!.id;
    if (!isDoctor && !isPatient) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      );
    }

    let consultation = await Consultation.findOne({ appointmentId });
    if (!consultation) {
      consultation = await Consultation.create({ appointmentId, messages: [] });
    }

    // Handle new message
    if (body.message) {
      consultation.messages.push({
        senderId: user!.id as unknown as import('mongoose').Types.ObjectId,
        senderName: user!.name,
        senderRole: user!.role,
        text: body.message,
        timestamp: new Date(),
      });
    }

    // Doctor-only updates
    if (isDoctor) {
      if (body.diagnosis !== undefined) consultation.diagnosis = body.diagnosis;
      if (body.prescription !== undefined) consultation.prescription = body.prescription;
      if (body.doctorNotes !== undefined) consultation.doctorNotes = body.doctorNotes;
      if (body.isCompleted) {
        consultation.isCompleted = true;
        consultation.completedAt = new Date();
        // Also update appointment status
        appointment.status = 'completed';
        await appointment.save();
      }
    }

    await consultation.save();

    return NextResponse.json({
      success: true,
      data: consultation,
    });
  } catch (error) {
    console.error('Consultation PATCH error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update consultation' },
      { status: 500 }
    );
  }
}
