// =============================================================================
// Utility / Helper Functions
// =============================================================================

import crypto from 'crypto';

// ---------------------------------------------------------------------------
// slugify – convert a human-readable string into a URL-safe slug
// ---------------------------------------------------------------------------

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')          // Replace spaces with hyphens
    .replace(/[^\w-]+/g, '')       // Remove non-word chars (except hyphens)
    .replace(/--+/g, '-')          // Collapse consecutive hyphens
    .replace(/^-+/, '')            // Trim leading hyphens
    .replace(/-+$/, '');           // Trim trailing hyphens
}

// ---------------------------------------------------------------------------
// generateResetToken – cryptographically random hex token for password reset
// ---------------------------------------------------------------------------

export function generateResetToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// ---------------------------------------------------------------------------
// generateInviteToken – cryptographically random hex token for group invites
// ---------------------------------------------------------------------------

export function generateInviteToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export const INVITE_TOKEN_EXPIRY_DAYS = 7;

// ---------------------------------------------------------------------------
// paginate – compute Prisma skip/take from page & limit query params
// ---------------------------------------------------------------------------

export function paginate(
  page: number | string = 1,
  limit: number | string = 20,
): { skip: number; take: number } {
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(Math.max(1, Number(limit) || 20), 100); // cap at 100

  return {
    skip: (pageNum - 1) * limitNum,
    take: limitNum,
  };
}

// ---------------------------------------------------------------------------
// sanitizeUser – strip sensitive fields before sending to the client
// ---------------------------------------------------------------------------

export function sanitizeUser<
  T extends Record<string, unknown>,
>(user: T): Omit<T, 'password' | 'refreshToken'> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, refreshToken, ...safe } = user;
  return safe as Omit<T, 'password' | 'refreshToken'>;
}

// ---------------------------------------------------------------------------
// formatPaginationMeta – build pagination metadata for list responses
// ---------------------------------------------------------------------------

export function formatPaginationMeta(
  total: number,
  page: number | string,
  limit: number | string,
) {
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(Math.max(1, Number(limit) || 20), 100);
  const totalPages = Math.ceil(total / limitNum);

  return {
    total,
    page: pageNum,
    limit: limitNum,
    totalPages,
    hasNextPage: pageNum < totalPages,
    hasPrevPage: pageNum > 1,
  };
}
