/**
 * Assessments API Routes
 * 
 * GET /api/assessments - Get user's assessments
 * POST /api/assessments - Create new assessment
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import connectToDatabase from '@/lib/mongodb';
import Assessment from '@/models/Assessment';

// GET - Fetch user's assessments
export async function GET(request: NextRequest) {
  try {
    const { user, response } = await verifyAuth(request);
    if (response) return response;

    await connectToDatabase();

    const limit = parseInt(request.nextUrl.searchParams.get('limit') || '20');
    const assessments = await Assessment.findByUserId(user!.id, limit);

    return NextResponse.json({
      success: true,
      data: assessments,
    });
  } catch (error) {
    console.error('Get assessments error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch assessments' },
      { status: 500 }
    );
  }
}

// POST - Create new assessment
export async function POST(request: NextRequest) {
  try {
    const { user, response } = await verifyAuth(request);
    if (response) return response;

    const body = await request.json();
    const {
      symptomText,
      selectedSymptoms,
      predictedCondition,
      confidence,
      urgency,
      recommendedDoctorType,
      aiExplanation,
      topSymptomMatches,
      offlineId,
      syncedFromOffline,
    } = body;

    // Validate required fields
    if (!symptomText || !predictedCondition || !urgency) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Check for duplicate (offline sync case)
    if (offlineId) {
      const existing = await Assessment.findByOfflineId(offlineId);
      if (existing) {
        return NextResponse.json({
          success: true,
          data: existing,
          message: 'Assessment already exists',
        });
      }
    }

    // Create assessment
    const assessment = await Assessment.create({
      userId: user!.id,
      symptomText,
      selectedSymptoms: selectedSymptoms || [],
      predictedCondition,
      confidence: confidence || 0,
      urgency,
      recommendedDoctorType: recommendedDoctorType || 'General Physician',
      aiExplanation: aiExplanation || '',
      topSymptomMatches: topSymptomMatches || [],
      offlineId,
      syncedFromOffline: syncedFromOffline || false,
    });

    return NextResponse.json(
      {
        success: true,
        data: assessment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create assessment error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create assessment' },
      { status: 500 }
    );
  }
}
