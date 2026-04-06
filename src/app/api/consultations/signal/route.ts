/**
 * Signaling API Route
 * 
 * REST-based WebRTC signaling endpoint.
 * - POST: Send offer, answer, or ICE candidate
 * - GET:  Poll for pending signals
 * 
 * Uses MongoDB with TTL (auto-expire after 5 min) instead of WebSockets.
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import connectToDatabase from '@/lib/mongodb';
import Signal from '@/models/Signal';

/**
 * POST /api/consultations/signal
 * Send a signaling message (offer, answer, or ICE candidate)
 */
export async function POST(request: NextRequest) {
  const { user, response: authResponse } = await verifyAuth(request);
  if (authResponse) return authResponse;

  try {
    await connectToDatabase();
    const body = await request.json();
    const { appointmentId, fromRole, toRole, type, data } = body;

    if (!appointmentId || !fromRole || !toRole || !type || !data) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate role matches authenticated user
    if (fromRole !== user!.role) {
      return NextResponse.json(
        { success: false, error: 'Role mismatch' },
        { status: 403 }
      );
    }

    const signal = await Signal.create({
      appointmentId,
      fromRole,
      toRole,
      type,
      data,
    });

    return NextResponse.json({ success: true, signalId: signal._id });
  } catch (error) {
    console.error('Signal POST error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send signal' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/consultations/signal?appointmentId=X&role=Y
 * Poll for pending signals addressed to this role
 */
export async function GET(request: NextRequest) {
  const { user, response: authResponse } = await verifyAuth(request);
  if (authResponse) return authResponse;

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const appointmentId = searchParams.get('appointmentId');
    const role = searchParams.get('role');

    if (!appointmentId || !role) {
      return NextResponse.json(
        { success: false, error: 'Missing appointmentId or role' },
        { status: 400 }
      );
    }

    if (role !== user!.role) {
      return NextResponse.json(
        { success: false, error: 'Role mismatch' },
        { status: 403 }
      );
    }

    // Find unconsumed signals addressed to this role
    const signals = await Signal.find({
      appointmentId,
      toRole: role,
      consumed: false,
    })
      .sort({ createdAt: 1 })
      .limit(20)
      .lean();

    // Mark them as consumed
    if (signals.length > 0) {
      const ids = signals.map((s) => s._id);
      await Signal.updateMany(
        { _id: { $in: ids } },
        { $set: { consumed: true } }
      );
    }

    return NextResponse.json({
      success: true,
      signals: signals.map((s) => ({
        type: s.type,
        data: s.data,
        fromRole: s.fromRole,
      })),
    });
  } catch (error) {
    console.error('Signal GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to poll signals' },
      { status: 500 }
    );
  }
}
