/**
 * Get Current User API Route
 * 
 * GET /api/auth/me
 * 
 * Returns the currently authenticated user's data.
 * Used to check auth status and get user info on client.
 * 
 * POST /api/auth/me (logout)
 * 
 * Logs out the current user by removing the auth cookie.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, removeAuthCookie } from '@/lib/auth';
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';

export async function GET() {
  try {
    // Get current user from JWT
    const jwtUser = await getCurrentUser();

    if (!jwtUser) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated', user: null },
        { status: 401 }
      );
    }

    // Optionally fetch fresh user data from database
    await connectToDatabase();
    const user = await User.findById(jwtUser.id).select('-password');

    if (!user) {
      // User was deleted from database but still has valid token
      await removeAuthCookie();
      return NextResponse.json(
        { success: false, error: 'User not found', user: null },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        specialization: user.specialization,
        phone: user.phone,
        avatar: user.avatar,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Get current user error:', error);

    return NextResponse.json(
      { success: false, error: 'An error occurred' },
      { status: 500 }
    );
  }
}

// Logout endpoint
export async function DELETE() {
  try {
    await removeAuthCookie();

    return NextResponse.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    console.error('Logout error:', error);

    return NextResponse.json(
      { success: false, error: 'An error occurred during logout' },
      { status: 500 }
    );
  }
}
