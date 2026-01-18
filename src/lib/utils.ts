import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import slugifyLib from "slugify"
import { formatDistanceToNow, format } from "date-fns"

// ============================================================================
// STYLING UTILITIES
// ============================================================================

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ============================================================================
// SLUG UTILITIES
// ============================================================================

export function generateSlug(text: string): string {
  return slugifyLib(text, {
    lower: true,
    strict: true,
    trim: true,
  }).substring(0, 50);
}

export async function generateUniqueSlug(
  text: string,
  checkExists: (slug: string) => Promise<boolean>
): Promise<string> {
  let baseSlug = generateSlug(text);

  // Handle empty slug
  if (!baseSlug) {
    baseSlug = 'untitled';
  }

  let finalSlug = baseSlug;
  let counter = 0;

  while ((await checkExists(finalSlug)) && counter < 100) {
    const suffix = Math.random().toString(36).substring(2, 6);
    finalSlug = `${baseSlug}-${suffix}`;
    counter++;
  }

  if (counter >= 100) {
    const uuidSuffix = crypto.randomUUID().substring(0, 8);
    finalSlug = `${baseSlug}-${uuidSuffix}`;
  }

  return finalSlug;
}

// ============================================================================
// DATE UTILITIES
// ============================================================================

export function formatRelativeDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

// Alias for formatRelativeDate
export const formatRelativeTime = formatRelativeDate;

export function formatShortDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'd MMM \'yy');
}

export function formatFullDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'MMMM d, yyyy');
}

// ============================================================================
// STRING UTILITIES
// ============================================================================

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return '??';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// ============================================================================
// URL UTILITIES
// ============================================================================

export function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{10,12})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{10,12})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export function extractTweetId(url: string): string | null {
  const match = url.match(/(?:twitter\.com|x\.com)\/\w+\/status\/(\d+)/);
  return match ? match[1] : null;
}

export function isExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname !== 'localhost' && parsed.hostname !== window.location.hostname;
  } catch {
    return false;
  }
}

/**
 * Safely extracts hostname from a URL string.
 * Returns null if URL is invalid or cannot be parsed.
 */
export function getHostname(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.hostname;
  } catch {
    return null;
  }
}

// ============================================================================
// NUMBER UTILITIES
// ============================================================================

export function formatNumber(num: number): string {
  if (num >= 1_000_000) {
    return (num / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  }
  if (num >= 1_000) {
    return (num / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  }
  return num.toString();
}

// ============================================================================
// BLURHASH UTILITIES
// ============================================================================

export function blurhashToDataURL(blurhash: string): string {
  // Simple placeholder - actual blurhash decoding happens on render
  // This returns a tiny SVG placeholder
  return `data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect fill='%231e293b' width='1' height='1'/%3E%3C/svg%3E`;
}
