import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------

/**
 * Format a date to a human-readable string.
 * Accepts a Date object, ISO string, or timestamp number.
 *
 * @example formatDate('2024-06-15T10:30:00Z') // "Jun 15, 2024"
 * @example formatDate(new Date(), 'MMMM d, yyyy') // "June 15, 2024"
 */
export function formatDate(
  date: Date | string | number,
  pattern: string = 'MMM d, yyyy',
): string {
  const parsed = typeof date === 'string' ? parseISO(date) : new Date(date);
  if (!isValid(parsed)) return 'Invalid date';
  return format(parsed, pattern);
}

/**
 * Format a date relative to now ("2 hours ago", "3 days ago", etc.).
 *
 * @example formatRelativeTime('2024-06-15T10:30:00Z') // "2 hours ago"
 */
export function formatRelativeTime(
  date: Date | string | number,
  options?: { addSuffix?: boolean },
): string {
  const parsed = typeof date === 'string' ? parseISO(date) : new Date(date);
  if (!isValid(parsed)) return 'Invalid date';
  return formatDistanceToNow(parsed, { addSuffix: options?.addSuffix ?? true });
}

// ---------------------------------------------------------------------------
// String helpers
// ---------------------------------------------------------------------------

/**
 * Truncate text to a maximum length and append an ellipsis.
 *
 * @example truncateText('Hello World', 5) // "Hello..."
 */
export function truncateText(text: string, maxLength: number): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '...';
}

/**
 * Get the initials from a name (first letter of each word, up to 2 letters).
 *
 * @example getInitials('John Doe') // "JD"
 * @example getInitials('Alice') // "A"
 * @example getInitials('Mary Jane Watson') // "MJ"
 */
export function getInitials(name: string): string {
  if (!name) return '';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

// ---------------------------------------------------------------------------
// CSS / class-name helpers
// ---------------------------------------------------------------------------

/**
 * Merge class name strings, filtering out falsy values.
 * A lightweight alternative to clsx / classnames libraries.
 *
 * @example classNames('btn', isActive && 'btn-active', 'px-4') // "btn btn-active px-4"
 */
export function classNames(
  ...classes: (string | boolean | undefined | null)[]
): string {
  return classes.filter(Boolean).join(' ');
}

// ---------------------------------------------------------------------------
// Miscellaneous
// ---------------------------------------------------------------------------

/**
 * Capitalize the first letter of a string.
 *
 * @example capitalize('hello') // "Hello"
 */
export function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Safely parse a JSON string. Returns null on failure instead of throwing.
 */
export function safeJsonParse<T = unknown>(json: string): T | null {
  try {
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

/**
 * Generate a simple slug from a string.
 *
 * @example slugify('Hello World!') // "hello-world"
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Format a number with commas for readability.
 *
 * @example formatNumber(1234567) // "1,234,567"
 */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-US').format(num);
}
