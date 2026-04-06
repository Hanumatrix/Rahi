'use client';

/**
 * useAuth Hook
 * 
 * Custom React hook for managing authentication state.
 * 
 * FEATURES:
 * - Fetch current user on mount
 * - Login/Signup functions
 * - Logout function
 * - Loading state
 * - Error handling
 * - **Offline-capable**: Caches user session in localStorage so that
 *   protected pages can render immediately without a network request.
 * 
 * ACADEMIC EXPLANATION:
 * In rural areas with intermittent connectivity, waiting for an API
 * call to /api/auth/me before rendering the dashboard creates a poor
 * experience (infinite loading spinner). By caching the authenticated
 * user in localStorage, we can:
 * 1. Render the UI instantly with cached data
 * 2. Validate the session in the background when online
 * 3. Gracefully handle stale sessions
 */

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

const AUTH_CACHE_KEY = 'ruralcare_cached_user';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'patient' | 'doctor';
  specialization?: string;
  phone?: string;
  avatar?: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
}

interface LoginParams {
  email: string;
  password: string;
}

interface SignupParams extends LoginParams {
  name: string;
  role?: 'patient' | 'doctor';
  specialization?: string;
  phone?: string;
}

/**
 * Get cached user from localStorage (instant, no async)
 */
function getCachedUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const cached = localStorage.getItem(AUTH_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
}

/**
 * Save user to localStorage cache
 */
function setCachedUser(user: User | null) {
  if (typeof window === 'undefined') return;
  try {
    if (user) {
      localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(AUTH_CACHE_KEY);
    }
  } catch {
    // localStorage might be full or disabled — ignore
  }
}

export function useAuth() {
  // Always start with loading=true to match the server render and avoid
  // hydration mismatch.  The cached user is applied in useEffect below.
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isLoading: true,
    error: null,
  });

  const router = useRouter();

  // Fetch current user on mount (background validation)
  const fetchUser = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me');
      const data = await response.json();

      if (data.success && data.user) {
        setCachedUser(data.user);
        setAuthState({
          user: data.user,
          isLoading: false,
          error: null,
        });
      } else {
        // Session expired or invalid — clear cache
        setCachedUser(null);
        setAuthState({
          user: null,
          isLoading: false,
          error: null,
        });
      }
    } catch (error) {
      console.error('Failed to fetch user:', error);
      // Network error — keep cached user if available
      const fallbackUser = getCachedUser();
      setAuthState({
        user: fallbackUser,
        isLoading: false,
        error: fallbackUser ? null : 'Failed to fetch user',
      });
    }
  }, []);

  useEffect(() => {
    // Immediately apply any cached user so the UI renders without waiting
    // for the network.  This runs only on the client (after hydration).
    const cached = getCachedUser();
    if (cached) {
      setAuthState({ user: cached, isLoading: false, error: null });
    }
    // Then validate session against the server in the background
    fetchUser();
  }, [fetchUser]);

  // Login function
  const login = useCallback(async ({ email, password }: LoginParams) => {
    setAuthState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success) {
        setCachedUser(data.user);
        setAuthState({
          user: data.user,
          isLoading: false,
          error: null,
        });

        // Redirect to appropriate dashboard
        router.push(data.user.role === 'doctor' ? '/dashboard/doctor' : '/dashboard/patient');
        return { success: true };
      } else {
        setAuthState({
          user: null,
          isLoading: false,
          error: data.error || 'Login failed',
        });
        return { success: false, error: data.error };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      setAuthState({
        user: null,
        isLoading: false,
        error: errorMessage,
      });
      return { success: false, error: errorMessage };
    }
  }, [router]);

  // Signup function
  const signup = useCallback(async (params: SignupParams) => {
    setAuthState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      const data = await response.json();

      if (data.success) {
        setCachedUser(data.user);
        setAuthState({
          user: data.user,
          isLoading: false,
          error: null,
        });

        // Redirect to appropriate dashboard
        router.push(data.user.role === 'doctor' ? '/dashboard/doctor' : '/dashboard/patient');
        return { success: true };
      } else {
        setAuthState({
          user: null,
          isLoading: false,
          error: data.error || 'Signup failed',
        });
        return { success: false, error: data.error };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Signup failed';
      setAuthState({
        user: null,
        isLoading: false,
        error: errorMessage,
      });
      return { success: false, error: errorMessage };
    }
  }, [router]);

  // Logout function
  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/me', { method: 'DELETE' });
    } catch (error) {
      console.error('Logout error:', error);
    }
    // Always clear local state, even if network fails
    setCachedUser(null);
    setAuthState({
      user: null,
      isLoading: false,
      error: null,
    });
    router.push('/');
  }, [router]);

  return {
    user: authState.user,
    isLoading: authState.isLoading,
    error: authState.error,
    isAuthenticated: !!authState.user,
    login,
    signup,
    logout,
    refetch: fetchUser,
  };
}

export default useAuth;
