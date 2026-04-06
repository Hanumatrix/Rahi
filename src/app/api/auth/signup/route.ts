/**
 * Signup API Route
 * 
 * POST /api/auth/signup
 * 
 * Creates a new user account (patient or doctor).
 * 
 * Request body:
 * - email: string (required)
 * - password: string (required, min 6 chars)
 * - name: string (required)
 * - role: 'patient' | 'doctor' (default: 'patient')
 * - specialization: string (required if doctor)
 * - phone: string (optional)
 */

import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';
import { generateToken, setAuthCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const { email, password, name, role = 'patient', specialization, phone } = body;

    // Validate required fields
    if (!email || !password || !name) {
      return NextResponse.json(
        { success: false, error: 'Email, password, and name are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Validate role
    if (!['patient', 'doctor'].includes(role)) {
      return NextResponse.json(
        { success: false, error: 'Role must be patient or doctor' },
        { status: 400 }
      );
    }

    // Validate specialization for doctors
    if (role === 'doctor' && !specialization) {
      return NextResponse.json(
        { success: false, error: 'Specialization is required for doctors' },
        { status: 400 }
      );
    }

    // Connect to database
    await connectToDatabase();

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    // Create new user
    const user = await User.create({
      email: email.toLowerCase(),
      password,
      name,
      role,
      specialization: role === 'doctor' ? specialization : undefined,
      phone,
    });

    // Generate JWT token
    const token = await generateToken({
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
    });

    // Set auth cookie
    await setAuthCookie(token);

    // Return success response (without password)
    return NextResponse.json(
      {
        success: true,
        message: 'Account created successfully',
        user: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          role: user.role,
          specialization: user.specialization,
          avatar: user.avatar,
        },
        token,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Signup error:', error);

    // Handle mongoose validation errors
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'An error occurred during signup' },
      { status: 500 }
    );
  }
}
