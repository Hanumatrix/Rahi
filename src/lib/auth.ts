/**
 * Authentication Utilities
 * 
 * Provides JWT-based authentication for the RuralCare application.
 * Uses the 'jose' library which is Edge-compatible (works in middleware).
 * 
 * ACADEMIC EXPLANATION:
 * JWT (JSON Web Token) is a compact, URL-safe means of representing claims
 * between two parties. The token consists of three parts:
 * 1. Header: Algorithm and token type
 * 2. Payload: User data (claims)
 * 3. Signature: Verification that token hasn't been tampered with
 * 
 * We use HS256 (HMAC with SHA-256) for signing, which is symmetric encryption.
 * The same secret key is used for signing and verification.
 */

import { SignJWT, jwtVerify, type JWTPayload } from 'jose';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

// JWT Configuration
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-fallback-secret-min-32-characters'
);
const JWT_EXPIRY = process.env.JWT_EXPIRY || '7d';
const COOKIE_NAME = 'ruralcare_auth';

/**
 * User payload stored in JWT
 */
export interface JWTUserPayload extends JWTPayload {
  id: string;
  email: string;
  name: string;
  role: 'patient' | 'doctor';
}

/**
 * Generate a JWT token for a user
 */
export async function generateToken(user: {
  id: string;
  email: string;
  name: string;
  role: 'patient' | 'doctor';
}): Promise<string> {
  const token = await new SignJWT({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRY)
    .setIssuer('ruralcare')
    .setAudience('ruralcare-users')
    .sign(JWT_SECRET);

  return token;
}

/**
 * Verify and decode a JWT token
 */
export async function verifyToken(token: string): Promise<JWTUserPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET, {
      issuer: 'ruralcare',
      audience: 'ruralcare-users',
    });

    return payload as JWTUserPayload;
  } catch (error) {
    console.error('JWT verification failed:', error);
    return null;
  }
}

/**
 * Set auth cookie with JWT token
 */
export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  
  // Parse expiry for cookie maxAge
  const expiryMatch = JWT_EXPIRY.match(/(\d+)([dhms])/);
  let maxAge = 7 * 24 * 60 * 60; // Default 7 days in seconds
  
  if (expiryMatch) {
    const value = parseInt(expiryMatch[1]);
    const unit = expiryMatch[2];
    
    switch (unit) {
      case 'd':
        maxAge = value * 24 * 60 * 60;
        break;
      case 'h':
        maxAge = value * 60 * 60;
        break;
      case 'm':
        maxAge = value * 60;
        break;
      case 's':
        maxAge = value;
        break;
    }
  }

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge,
    path: '/',
  });
}

/**
 * Remove auth cookie (logout)
 */
export async function removeAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

/**
 * Get auth token from cookies
 */
export async function getAuthToken(): Promise<string | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(COOKIE_NAME);
  return cookie?.value || null;
}

/**
 * Get current authenticated user from cookies
 */
export async function getCurrentUser(): Promise<JWTUserPayload | null> {
  const token = await getAuthToken();
  if (!token) return null;
  return verifyToken(token);
}

/**
 * Middleware helper: Verify auth from request
 */
export async function verifyAuth(
  request: NextRequest
): Promise<{ user: JWTUserPayload | null; response?: NextResponse }> {
  // Try to get token from cookie first
  let token = request.cookies.get(COOKIE_NAME)?.value;

  // Fallback to Authorization header
  if (!token) {
    const authHeader = request.headers.get('Authorization');
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    }
  }

  if (!token) {
    return {
      user: null,
      response: NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      ),
    };
  }

  const user = await verifyToken(token);
  
  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      ),
    };
  }

  return { user };
}

/**
 * Helper to require specific role
 */
export function requireRole(
  user: JWTUserPayload | null,
  allowedRoles: ('patient' | 'doctor')[]
): NextResponse | null {
  if (!user) {
    return NextResponse.json(
      { success: false, error: 'Authentication required' },
      { status: 401 }
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return NextResponse.json(
      { success: false, error: 'Insufficient permissions' },
      { status: 403 }
    );
  }

  return null; // No error, user has required role
}
