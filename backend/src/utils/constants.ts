// =============================================================================
// Application Constants
// =============================================================================

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

// ---------------------------------------------------------------------------
// File Uploads
// ---------------------------------------------------------------------------

export const UPLOAD_DIR = 'uploads';

export const ALLOWED_IMAGE_TYPES: string[] = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
];

/** Maximum file size in bytes (default 5 MB) */
export const MAX_FILE_SIZE: number = Number(process.env.UPLOAD_MAX_SIZE) || 5 * 1024 * 1024;

// ---------------------------------------------------------------------------
// Forum / Post Categories
// ---------------------------------------------------------------------------

export const FORUM_CATEGORIES: string[] = [
  'General Discussion',
  'New Dads',
  'Toddler Years',
  'School Age',
  'Teenagers',
  'Co-Parenting',
  'Single Dads',
  'Work-Life Balance',
  'Health & Fitness',
  'Mental Health',
  'Dad Jokes',
  'Recipes & Cooking',
  'DIY & Home Projects',
  'Travel & Outdoors',
  'Tech & Gadgets',
  'Finance & Planning',
  'Relationship Advice',
  'Milestones & Wins',
  'Rants & Vents',
  'Recommendations',
];

// ---------------------------------------------------------------------------
// Dad Types (user profile metadata)
// ---------------------------------------------------------------------------

export const DAD_TYPES: string[] = [
  'New Dad',
  'Expecting Dad',
  'Single Dad',
  'Stay-at-Home Dad',
  'Working Dad',
  'Co-Parenting Dad',
  'Step Dad',
  'Adoptive Dad',
  'Granddad',
  'Dad of Multiples',
  'Military Dad',
  'Remote-Working Dad',
  'Entrepreneur Dad',
];

// ---------------------------------------------------------------------------
// User Roles
// ---------------------------------------------------------------------------

export const USER_ROLES = {
  USER: 'USER',
  MODERATOR: 'MODERATOR',
  ADMIN: 'ADMIN',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

// ---------------------------------------------------------------------------
// Notification Types
// ---------------------------------------------------------------------------

export const NOTIFICATION_TYPES = {
  LIKE: 'LIKE',
  COMMENT: 'COMMENT',
  FOLLOW: 'FOLLOW',
  MESSAGE: 'MESSAGE',
  GROUP_INVITE: 'GROUP_INVITE',
  EVENT_REMINDER: 'EVENT_REMINDER',
  MENTION: 'MENTION',
  SYSTEM: 'SYSTEM',
} as const;

export type NotificationType =
  (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];
