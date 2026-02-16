// =============================================================================
// JWT Configuration & Helpers
// =============================================================================

import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';

// ---------------------------------------------------------------------------
// Secrets & Expiry
// ---------------------------------------------------------------------------

export const JWT_SECRET: string =
  process.env.JWT_SECRET || 'dev-access-secret-change-me';

export const JWT_REFRESH_SECRET: string =
  process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me';

export const ACCESS_TOKEN_EXPIRY: string =
  process.env.JWT_EXPIRES_IN || '15m';

export const REFRESH_TOKEN_EXPIRY: string =
  process.env.JWT_REFRESH_EXPIRES_IN || '7d';

// ---------------------------------------------------------------------------
// Token Payload Interfaces
// ---------------------------------------------------------------------------

export interface AccessTokenPayload extends JwtPayload {
  userId: string;
  role: string;
}

export interface RefreshTokenPayload extends JwtPayload {
  userId: string;
}

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

export function generateAccessToken(userId: string, role: string): string {
  const options: SignOptions = { expiresIn: ACCESS_TOKEN_EXPIRY as jwt.SignOptions['expiresIn'] };
  return jwt.sign({ userId, role }, JWT_SECRET, options);
}

export function generateRefreshToken(userId: string): string {
  const options: SignOptions = { expiresIn: REFRESH_TOKEN_EXPIRY as jwt.SignOptions['expiresIn'] };
  return jwt.sign({ userId }, JWT_REFRESH_SECRET, options);
}

// ---------------------------------------------------------------------------
// Verifiers
// ---------------------------------------------------------------------------

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, JWT_SECRET) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, JWT_REFRESH_SECRET) as RefreshTokenPayload;
}
