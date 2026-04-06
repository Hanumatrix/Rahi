/**
 * Doctors API Route
 * 
 * GET /api/doctors - Get list of available doctors
 */

import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const specialization = request.nextUrl.searchParams.get('specialization');

    // Build query
    const query: Record<string, unknown> = { role: 'doctor' };
    if (specialization) {
      query.specialization = specialization;
    }

    // Get doctors
    const doctors = await User.find(query)
      .select('name email specialization phone avatar createdAt')
      .sort({ name: 1 });

    // Get unique specializations
    const specializations = await User.distinct('specialization', { role: 'doctor' });

    return NextResponse.json({
      success: true,
      data: {
        doctors,
        specializations: specializations.filter(Boolean),
      },
    });
  } catch (error) {
    console.error('Get doctors error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch doctors' },
      { status: 500 }
    );
  }
}
