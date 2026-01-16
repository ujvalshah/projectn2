import { z } from 'zod';

// ============================================================================
// MEDIA VALIDATION SCHEMAS
// ============================================================================

export const imageMediaItemSchema = z.object({
  type: z.literal('image'),
  url: z.string().url(),
  width: z.number().positive(),
  height: z.number().positive(),
  blurhash: z.string().min(6),
  alt: z.string().optional(),
});

export const youtubeMediaItemSchema = z.object({
  type: z.literal('youtube'),
  videoId: z.string().regex(/^[a-zA-Z0-9_-]{10,12}$/, 'Invalid YouTube video ID'),
  title: z.string(),
  thumbnailUrl: z.string().url(),
});

export const tweetMediaItemSchema = z.object({
  type: z.literal('tweet'),
  id: z.string().min(1),
  fallbackUrl: z.string().url().optional(),
});

export const linkMediaItemSchema = z.object({
  type: z.literal('link'),
  url: z.string().url(),
  title: z.string(),
  description: z.string().optional(),
  imageUrl: z.string().url().optional(),
  siteName: z.string().optional(),
});

export const mediaItemSchema = z.discriminatedUnion('type', [
  imageMediaItemSchema,
  youtubeMediaItemSchema,
  tweetMediaItemSchema,
  linkMediaItemSchema,
]);

export const mediaMetadataSchema = z.array(mediaItemSchema);

// ============================================================================
// POST VALIDATION SCHEMAS
// ============================================================================

export const createPostSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  contentText: z.string().max(5000, 'Content too long').optional(),
  primaryUrl: z.string().url('Invalid URL').optional().or(z.literal('')),
  mediaMetadata: mediaMetadataSchema.default([]),
  visibility: z.enum(['public', 'unlisted', 'private']).default('public'),
  status: z.enum(['draft', 'published']).default('published'),
  tagIds: z.array(z.string().uuid()).optional(),
  communityIds: z.array(z.string().uuid()).optional(),
});

export const updatePostSchema = createPostSchema.partial().extend({
  id: z.string().uuid(),
});

// ============================================================================
// USER VALIDATION SCHEMAS
// ============================================================================

export const updateUserProfileSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username too long')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
    .optional(),
  fullName: z.string().max(100, 'Name too long').optional(),
  bio: z.string().max(500, 'Bio too long').optional(),
  avatarUrl: z.string().url('Invalid avatar URL').optional().or(z.literal('')),
  themePreference: z.enum(['light', 'dark', 'system']).optional(),
});

// ============================================================================
// AUTH VALIDATION SCHEMAS
// ============================================================================

export const signUpSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username too long')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
});

export const signInSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const newPasswordSchema = z.object({
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

// ============================================================================
// COMMUNITY VALIDATION SCHEMAS
// ============================================================================

export const createCommunitySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  description: z.string().max(500, 'Description too long').optional(),
  isModerated: z.boolean().default(false),
});

// ============================================================================
// COLLECTION VALIDATION SCHEMAS
// ============================================================================

export const createCollectionSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title too long'),
  visibility: z.enum(['public', 'unlisted', 'private']).default('public'),
});

export const updateCollectionSchema = createCollectionSchema.partial().extend({
  id: z.string().uuid(),
});

// ============================================================================
// BOOKMARK VALIDATION SCHEMAS
// ============================================================================

export const createBookmarkFolderSchema = z.object({
  name: z.string().min(1, 'Name is required').max(50, 'Name too long'),
});

export const moveBookmarkSchema = z.object({
  postId: z.string().uuid(),
  folderId: z.string().uuid().nullable(),
});

// ============================================================================
// FILE UPLOAD VALIDATION
// ============================================================================

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_DAILY_UPLOADS = 50;
export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const fileUploadSchema = z.object({
  size: z.number().max(MAX_FILE_SIZE, 'File too large (max 10MB)'),
  type: z.enum(ALLOWED_IMAGE_TYPES, {
    message: 'Invalid file type. Allowed: JPEG, PNG, WebP, GIF',
  }),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type CreateBookmarkFolderInput = z.infer<typeof createBookmarkFolderSchema>;
