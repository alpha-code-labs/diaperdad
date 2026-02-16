// =============================================================================
// Auth Service
// Handles registration, login, logout, token refresh, password reset, and
// current-user retrieval.
// =============================================================================

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { sanitizeUser } from '../utils/helpers';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  JWT_SECRET,
} from '../config/jwt';
import { createNotification } from './notificationService';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface RegisterData {
  email: string;
  password: string;
  displayName: string;
  dadType?: 'NEW_DAD' | 'EXPERIENCED_DAD' | 'SINGLE_DAD' | 'STAY_AT_HOME_DAD' | 'WORKING_DAD' | 'EXPECTING';
  phone?: string;
}

interface AuthResponse {
  user: Record<string, unknown>;
  accessToken: string;
  refreshToken: string;
  isNewUser?: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const BCRYPT_ROUNDS = 10;
const RESET_TOKEN_EXPIRY = '1h';

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Register a new user account.
 */
export async function register(data: RegisterData): Promise<AuthResponse> {
  const { email, password, displayName, dadType, phone } = data;

  // Check for existing user
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // Create user
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      displayName,
      dadType: dadType ?? undefined,
      phone: phone ?? undefined,
    },
  });

  // Generate tokens
  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);

  // Persist refresh token
  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken },
  });

  // Welcome notification
  try {
    await createNotification({
      userId: user.id,
      type: 'SYSTEM',
      title: 'Welcome to DadPlatform!',
      body: 'Complete your profile and start connecting with other dads.',
      linkUrl: '/dashboard',
    });
  } catch (e) { console.error('[Notification]', e); }

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
}

/**
 * Authenticate a user with email and password.
 */
export async function login(email: string, password: string): Promise<AuthResponse> {
  // Find user by email
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  // Google-only accounts have no password — prompt them to use Google sign-in
  if (!user.password) {
    throw new AppError('This account uses Google sign-in. Please use "Continue with Google".', 400);
  }

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  // Generate tokens
  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);

  // Save refresh token to user record
  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken },
  });

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
}

/**
 * Log out a user by clearing their stored refresh token.
 */
export async function logout(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { refreshToken: null },
  });
}

/**
 * Issue a new access token using a valid refresh token.
 */
export async function refreshTokenService(token: string): Promise<{ accessToken: string; refreshToken: string }> {
  // Verify the refresh token JWT
  let payload: { userId: string };
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  // Ensure the user exists and the token matches the one stored in the DB
  const user = await prisma.user.findUnique({ where: { id: payload.userId } });
  if (!user) {
    throw new AppError('User not found', 404);
  }
  if (user.refreshToken !== token) {
    throw new AppError('Refresh token has been revoked', 401);
  }

  // Issue fresh tokens (rotate refresh token for security)
  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);

  // Persist the new refresh token so the old one can no longer be reused
  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken },
  });

  return { accessToken, refreshToken };
}

/**
 * Initiate the password-reset flow by generating a short-lived JWT reset
 * token.  In a production system the token would be emailed to the user;
 * here we return it so the caller (controller / email service) can handle
 * delivery.
 */
export async function forgotPassword(email: string): Promise<{ resetToken: string }> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Return silently to avoid leaking whether an email is registered
    // but still return a consistent shape so the controller can respond.
    throw new AppError('If this email is registered, a reset link has been sent', 200);
  }

  // Generate a reset token as a JWT with a short expiry
  const resetToken = jwt.sign(
    { userId: user.id, purpose: 'password-reset' },
    JWT_SECRET,
    { expiresIn: RESET_TOKEN_EXPIRY },
  );

  return { resetToken };
}

/**
 * Reset the user's password using a valid reset token.
 */
export async function resetPassword(token: string, newPassword: string): Promise<void> {
  // Verify the reset token
  let payload: { userId: string; purpose?: string };
  try {
    payload = jwt.verify(token, JWT_SECRET) as { userId: string; purpose?: string };
  } catch {
    throw new AppError('Invalid or expired reset token', 400);
  }

  if (payload.purpose !== 'password-reset') {
    throw new AppError('Invalid reset token', 400);
  }

  // Hash the new password
  const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  // Update the user's password and clear any existing refresh token for security
  await prisma.user.update({
    where: { id: payload.userId },
    data: {
      password: hashedPassword,
      refreshToken: null,
    },
  });
}

/**
 * Return the currently authenticated user's profile (sanitized).
 */
export async function getMe(userId: string): Promise<Record<string, unknown>> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found', 404);
  }

  return sanitizeUser(user);
}

/**
 * Authenticate (or create) a user via a Google ID token.
 * 1. Verify the token with Google.
 * 2. Look up by googleId (returning user) → log in.
 * 3. Look up by email (existing email/password user) → link Google account.
 * 4. Otherwise create a new user (password = null).
 * In all cases, issue our JWT pair.
 */
export async function googleLogin(credential: string): Promise<AuthResponse> {
  if (!googleClient) {
    throw new AppError('Google sign-in is not configured', 500);
  }

  // Verify the Google ID token
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError('Invalid Google credential', 401);
  }

  if (!payload || !payload.email) {
    throw new AppError('Unable to retrieve email from Google account', 400);
  }

  const googleId = payload.sub as string;
  const email = payload.email as string;
  const displayNameFromGoogle = (payload.name || email.split('@')[0]) as string;
  const picture = payload.picture as string | undefined;

  // 1. Try to find by googleId (returning Google user)
  let user = await prisma.user.findUnique({ where: { googleId } });
  let isNewUser = false;

  if (!user) {
    // 2. Try to find by email (existing email/password user → link accounts)
    user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      // Link Google ID to existing account
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId,
          avatarUrl: user.avatarUrl || picture || null,
        },
      });
    } else {
      // 3. Brand-new user via Google — no password
      user = await prisma.user.create({
        data: {
          email,
          displayName: displayNameFromGoogle,
          googleId,
          avatarUrl: picture || null,
          password: null,
        },
      });
      isNewUser = true;
    }
  }

  // Generate JWT pair
  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);

  // Persist refresh token
  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken },
  });

  // Welcome notification for new Google users
  if (isNewUser) {
    try {
      await createNotification({
        userId: user.id,
        type: 'SYSTEM',
        title: 'Welcome to DadPlatform!',
        body: 'Complete your profile and start connecting with other dads.',
        linkUrl: '/dashboard',
      });
    } catch (e) { console.error('[Notification]', e); }
  }

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
    isNewUser,
  };
}
