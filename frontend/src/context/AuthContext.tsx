'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import api from '@/lib/api';
import { connectSocket, disconnectSocket } from '@/lib/socket';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type UserRole = 'user' | 'moderator' | 'admin';

export type DadType =
  | 'NEW_DAD'
  | 'EXPERIENCED_DAD'
  | 'SINGLE_DAD'
  | 'STAY_AT_HOME_DAD'
  | 'WORKING_DAD'
  | 'EXPECTING';

export interface User {
  _id: string;
  id: string; // alias for _id – some components may use either
  email: string;
  displayName: string;
  dadType?: DadType;
  avatar?: string;
  avatarType?: 'UPLOAD' | 'SVG' | 'GOOGLE' | 'INITIAL';
  avatarSvgKey?: string;
  bio?: string;
  role: UserRole;
  isVerified?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface SignupData {
  displayName: string;
  email: string;
  password: string;
  dadType: DadType;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface AuthContextValue extends AuthState {
  /** Convenience alias – same as isLoading */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: SignupData) => Promise<void>;
  googleLogin: (credential: string) => Promise<{ isNewUser: boolean }>;
  logout: () => Promise<void>;
  clearError: () => void;
  updateUser: (user: User) => void;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

/** Resolve avatar URL from avatarType + related fields. */
function resolveAvatar(raw: Record<string, unknown>): string | undefined {
  const avatarType = (raw.avatarType as string) || '';
  const avatarUrl = (raw.avatarUrl as string) || '';
  const avatarSvgKey = (raw.avatarSvgKey as string) || '';

  switch (avatarType) {
    case 'UPLOAD':
      return avatarUrl ? `${API_BASE}${avatarUrl}` : undefined;
    case 'SVG':
      return avatarSvgKey ? `/avatars/${avatarSvgKey}.svg` : undefined;
    case 'GOOGLE':
      return avatarUrl || undefined;
    case 'INITIAL':
      return undefined;
    default:
      // Backward compat for users without avatarType set
      return (raw.avatar as string) || avatarUrl || undefined;
  }
}

/** Normalise a user object coming from the API so both `id` and `_id` exist. */
function normaliseUser(raw: Record<string, unknown>): User {
  const u = raw as unknown as User;
  // Backend returns uppercase enum values (ADMIN, MODERATOR, MEMBER);
  // frontend expects lowercase (admin, moderator, user).
  const roleStr = (u.role || 'user') as string;
  const roleMap: Record<string, UserRole> = {
    ADMIN: 'admin',
    MODERATOR: 'moderator',
    AUTHOR: 'moderator',
    MEMBER: 'user',
  };
  return {
    ...u,
    id: u.id || u._id,
    _id: u._id || u.id,
    avatar: resolveAvatar(raw),
    avatarType: (raw.avatarType as User['avatarType']) || undefined,
    avatarSvgKey: (raw.avatarSvgKey as string) || undefined,
    role: roleMap[roleStr] || (roleStr.toLowerCase() as UserRole),
  };
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  // ── Persist tokens ──────────────────────────────────────────────────────

  const saveTokens = useCallback((tokens: TokenPair) => {
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
    disconnectSocket();
  }, []);

  // ── Initialise: check for existing session on mount ─────────────────────

  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = localStorage.getItem('accessToken');
        if (!token) {
          setState((prev) => ({ ...prev, isLoading: false }));
          return;
        }

        const response = await api.get<{
          success: boolean;
          data: { user: User };
        }>('/auth/me');

        const currentUser = normaliseUser(
          response.data.data.user as unknown as Record<string, unknown>,
        );
        localStorage.setItem('user', JSON.stringify(currentUser));

        setState({
          user: currentUser,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });

        // Establish socket connection with the existing token
        connectSocket(token);
      } catch {
        // Token is invalid or expired – interceptor may have already cleared it
        clearAuth();
      }
    };

    initAuth();
  }, [clearAuth]);

  // ── Login ───────────────────────────────────────────────────────────────

  const login = useCallback(
    async (email: string, password: string): Promise<void> => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
      try {
        const response = await api.post<{
          success: boolean;
          data: { user: User; accessToken: string; refreshToken: string };
        }>('/auth/login', { email, password });

        const { user: rawUser, accessToken, refreshToken } = response.data.data;
        const loggedInUser = normaliseUser(
          rawUser as unknown as Record<string, unknown>,
        );

        saveTokens({ accessToken, refreshToken });
        localStorage.setItem('user', JSON.stringify(loggedInUser));

        setState({
          user: loggedInUser,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });

        // Establish socket connection
        connectSocket(accessToken);
      } catch (err: unknown) {
        let message = 'Login failed. Please check your credentials.';
        if (
          err &&
          typeof err === 'object' &&
          'response' in err &&
          err.response &&
          typeof err.response === 'object' &&
          'data' in err.response
        ) {
          const data = (err.response as { data?: { message?: string } }).data;
          if (data?.message && data.message !== 'Validation failed') message = data.message;
        } else if (err instanceof Error) {
          message = err.message;
        }

        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: message,
        }));
        throw err;
      }
    },
    [saveTokens],
  );

  // ── Signup ──────────────────────────────────────────────────────────────

  const signup = useCallback(
    async (data: SignupData): Promise<void> => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
      try {
        const response = await api.post<{
          success: boolean;
          data: { user: User; accessToken: string; refreshToken: string };
        }>('/auth/register', data);

        const { user: rawUser, accessToken, refreshToken } = response.data.data;
        const newUser = normaliseUser(
          rawUser as unknown as Record<string, unknown>,
        );

        saveTokens({ accessToken, refreshToken });
        localStorage.setItem('user', JSON.stringify(newUser));

        setState({
          user: newUser,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });

        // Establish socket connection
        connectSocket(accessToken);
      } catch (err: unknown) {
        let message = 'Signup failed. Please try again.';
        if (
          err &&
          typeof err === 'object' &&
          'response' in err &&
          err.response &&
          typeof err.response === 'object' &&
          'data' in err.response
        ) {
          const data = (err.response as { data?: { message?: string } }).data;
          if (data?.message && data.message !== 'Validation failed') message = data.message;
        } else if (err instanceof Error) {
          message = err.message;
        }

        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: message,
        }));
        throw err;
      }
    },
    [saveTokens],
  );

  // ── Google Login ────────────────────────────────────────────────────────

  const googleLogin = useCallback(
    async (credential: string): Promise<{ isNewUser: boolean }> => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
      try {
        const response = await api.post<{
          success: boolean;
          data: { user: User; accessToken: string; refreshToken: string; isNewUser?: boolean };
        }>('/auth/google', { credential });

        const { user: rawUser, accessToken, refreshToken, isNewUser } = response.data.data;
        const loggedInUser = normaliseUser(
          rawUser as unknown as Record<string, unknown>,
        );

        saveTokens({ accessToken, refreshToken });
        localStorage.setItem('user', JSON.stringify(loggedInUser));

        setState({
          user: loggedInUser,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });

        connectSocket(accessToken);

        return { isNewUser: isNewUser ?? false };
      } catch (err: unknown) {
        let message = 'Google sign-in failed. Please try again.';
        if (
          err &&
          typeof err === 'object' &&
          'response' in err &&
          err.response &&
          typeof err.response === 'object' &&
          'data' in err.response
        ) {
          const data = (err.response as { data?: { message?: string } }).data;
          if (data?.message && data.message !== 'Validation failed') message = data.message;
        } else if (err instanceof Error) {
          message = err.message;
        }

        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: message,
        }));
        throw err;
      }
    },
    [saveTokens],
  );

  // ── Logout ──────────────────────────────────────────────────────────────

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Even if the server call fails, we still clear local state
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  // ── Clear error ─────────────────────────────────────────────────────────

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  // ── Update user (for profile edits, avatar upload, etc.) ────────────────

  const updateUser = useCallback((updatedUser: User) => {
    const normalised = normaliseUser(
      updatedUser as unknown as Record<string, unknown>,
    );
    setState((prev) => ({
      ...prev,
      user: normalised,
    }));
    localStorage.setItem('user', JSON.stringify(normalised));
  }, []);

  // ── Context value ───────────────────────────────────────────────────────

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      loading: state.isLoading, // alias
      login,
      signup,
      googleLogin,
      logout,
      clearError,
      updateUser,
    }),
    [state, login, signup, googleLogin, logout, clearError, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
