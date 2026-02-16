// =============================================================================
// JWT Authentication Middleware
// =============================================================================

import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, AccessTokenPayload } from '../config/jwt';

// ---------------------------------------------------------------------------
// Extend Express Request to carry authenticated user data
// ---------------------------------------------------------------------------

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: string;
      };
    }
  }
}

// ---------------------------------------------------------------------------
// Required auth – returns 401 if token missing or invalid
// ---------------------------------------------------------------------------

export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  try {
    const payload: AccessTokenPayload = verifyAccessToken(token);
    req.user = { id: payload.userId, role: payload.role };
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// ---------------------------------------------------------------------------
// Optional auth – sets req.user if a valid token is present, otherwise
// continues without error (useful for public routes that behave differently
// for authenticated users).
// ---------------------------------------------------------------------------

export function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    return next();
  }

  try {
    const payload: AccessTokenPayload = verifyAccessToken(token);
    req.user = { id: payload.userId, role: payload.role };
  } catch {
    // Token invalid – silently continue without user context
  }

  next();
}
