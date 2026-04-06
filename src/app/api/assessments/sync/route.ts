/**
 * Assessments Sync API Route
 * 
 * POST /api/assessments/sync - Bulk sync offline assessments
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import connectToDatabase from '@/lib/mongodb';
import Assessment from '@/models/Assessment';

export async function POST(request: NextRequest) {
  try {
    const { user, response } = await verifyAuth(request);
    if (response) return response;

    const body = await request.json();

    // Handle single assessment sync
    if (!Array.isArray(body)) {
      const assessment = body;

      await connectToDatabase();

      // Check for duplicate
      if (assessment.offlineId) {
        const existing = await Assessment.findByOfflineId(assessment.offlineId);
        if (existing) {
          return NextResponse.json({
            success: true,
            data: existing,
            message: 'Assessment already synced',
          });
        }
      }

      // Create assessment
      const newAssessment = await Assessment.create({
        userId: user!.id,
        symptomText: assessment.symptomText,
        selectedSymptoms: assessment.selectedSymptoms || [],
        predictedCondition: assessment.predictedCondition,
        confidence: assessment.confidence || 0,
        urgency: assessment.urgency,
        recommendedDoctorType: assessment.recommendedDoctorType || 'General Physician',
        aiExplanation: assessment.aiExplanation || '',
        topSymptomMatches: assessment.topSymptomMatches || [],
        offlineId: assessment.offlineId || assessment.id,
        syncedFromOffline: true,
      });

      return NextResponse.json({
        success: true,
        data: newAssessment,
      });
    }

    // Handle bulk sync
    const assessments = body;
    await connectToDatabase();

    const results = {
      synced: 0,
      skipped: 0,
      errors: 0,
    };

    for (const assessment of assessments) {
      try {
        // Check for duplicate
        if (assessment.offlineId) {
          const existing = await Assessment.findByOfflineId(assessment.offlineId);
          if (existing) {
            results.skipped++;
            continue;
          }
        }

        await Assessment.create({
          userId: user!.id,
          symptomText: assessment.symptomText,
          selectedSymptoms: assessment.selectedSymptoms || [],
          predictedCondition: assessment.predictedCondition,
          confidence: assessment.confidence || 0,
          urgency: assessment.urgency,
          recommendedDoctorType: assessment.recommendedDoctorType || 'General Physician',
          aiExplanation: assessment.aiExplanation || '',
          topSymptomMatches: assessment.topSymptomMatches || [],
          offlineId: assessment.offlineId || assessment.id,
          syncedFromOffline: true,
        });

        results.synced++;
      } catch (error) {
        console.error('Error syncing assessment:', error);
        results.errors++;
      }
    }

    return NextResponse.json({
      success: true,
      results,
    });
  } catch (error) {
    console.error('Sync assessments error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to sync assessments' },
      { status: 500 }
    );
  }
}
