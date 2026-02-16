// =============================================================================
// Global Error Handler & AppError Class
// =============================================================================

import { Request, Response, NextFunction } from 'express';

// ---------------------------------------------------------------------------
// Custom Application Error
// ---------------------------------------------------------------------------

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Maintain proper prototype chain
    Object.setPrototypeOf(this, AppError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

// ---------------------------------------------------------------------------
// Prisma Error Codes
// ---------------------------------------------------------------------------

interface PrismaError extends Error {
  code?: string;
  meta?: { target?: string[] | string; cause?: string };
}

function isPrismaError(err: unknown): err is PrismaError {
  return (
    err instanceof Error &&
    'code' in err &&
    typeof (err as PrismaError).code === 'string'
  );
}

// ---------------------------------------------------------------------------
// Error Handler Middleware
// ---------------------------------------------------------------------------

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  // ── Log ────────────────────────────────────────────────────────────────
  console.error('[Error]', {
    name: err.name,
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // ── AppError (known operational errors) ────────────────────────────────
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
    });
    return;
  }

  // ── Prisma Errors ─────────────────────────────────────────────────────
  if (isPrismaError(err)) {
    switch (err.code) {
      // Unique constraint violation
      case 'P2002': {
        const target = Array.isArray(err.meta?.target)
          ? err.meta!.target.join(', ')
          : err.meta?.target ?? 'field';
        res.status(409).json({
          status: 'error',
          message: `A record with that ${target} already exists`,
        });
        return;
      }

      // Record not found (e.g. update / delete on non-existent row)
      case 'P2025': {
        const cause = err.meta?.cause ?? 'Record not found';
        res.status(404).json({
          status: 'error',
          message: typeof cause === 'string' ? cause : 'Record not found',
        });
        return;
      }

      // Foreign key constraint violation
      case 'P2003': {
        res.status(400).json({
          status: 'error',
          message: 'Related record not found',
        });
        return;
      }

      default:
        break;
    }
  }

  // ── JWT Errors ────────────────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    res.status(401).json({
      status: 'error',
      message: 'Invalid token',
    });
    return;
  }

  if (err.name === 'TokenExpiredError') {
    res.status(401).json({
      status: 'error',
      message: 'Token expired',
    });
    return;
  }

  // ── Multer Errors ─────────────────────────────────────────────────────
  if (err.name === 'MulterError') {
    res.status(400).json({
      status: 'error',
      message: (err as any).message || 'File upload error',
    });
    return;
  }

  // ── Fallback: unexpected / programmer error ───────────────────────────
  const statusCode = 500;
  const message =
    process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error';

  res.status(statusCode).json({
    status: 'error',
    message,
  });
}
