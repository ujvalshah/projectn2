'use server';

import { db } from '@/db';
import * as schema from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getUser } from '@/lib/supabase/server';
import { ActionResult } from '@/lib/errors';

// ============================================================================
// LIKES
// ============================================================================

export async function toggleLike(postId: string): Promise<ActionResult<{ liked: boolean }>> {
  const user = await getUser();

  if (!user) {
    return {
      success: false,
      error: 'You must be logged in to like posts',
    };
  }

  try {
    // Check if already liked
    const existing = await db
      .select()
      .from(schema.likes)
      .where(and(eq(schema.likes.userId, user.id), eq(schema.likes.postId, postId)))
      .limit(1);

    if (existing.length > 0) {
      // Unlike - delete the like
      await db
        .delete(schema.likes)
        .where(and(eq(schema.likes.userId, user.id), eq(schema.likes.postId, postId)));

      return { success: true, data: { liked: false } };
    } else {
      // Like - insert new like
      await db.insert(schema.likes).values({
        userId: user.id,
        postId,
      });

      return { success: true, data: { liked: true } };
    }
  } catch (error) {
    console.error('Failed to toggle like:', error);
    return {
      success: false,
      error: 'Failed to update like. Please try again.',
    };
  }
}

export async function getLikeStatus(postId: string): Promise<boolean> {
  const user = await getUser();

  if (!user) return false;

  const existing = await db
    .select()
    .from(schema.likes)
    .where(and(eq(schema.likes.userId, user.id), eq(schema.likes.postId, postId)))
    .limit(1);

  return existing.length > 0;
}

export async function getLikeStatuses(postIds: string[]): Promise<Record<string, boolean>> {
  const user = await getUser();

  if (!user || postIds.length === 0) {
    return {};
  }

  const likes = await db
    .select({ postId: schema.likes.postId })
    .from(schema.likes)
    .where(eq(schema.likes.userId, user.id));

  const likedPostIds = new Set(likes.map((l) => l.postId));

  return postIds.reduce((acc, id) => {
    acc[id] = likedPostIds.has(id);
    return acc;
  }, {} as Record<string, boolean>);
}

// ============================================================================
// BOOKMARKS
// ============================================================================

export async function toggleBookmark(
  postId: string,
  folderId?: string
): Promise<ActionResult<{ bookmarked: boolean }>> {
  const user = await getUser();

  if (!user) {
    return {
      success: false,
      error: 'You must be logged in to bookmark posts',
    };
  }

  try {
    // Check if already bookmarked
    const existing = await db
      .select()
      .from(schema.bookmarks)
      .where(and(eq(schema.bookmarks.userId, user.id), eq(schema.bookmarks.postId, postId)))
      .limit(1);

    if (existing.length > 0) {
      // Remove bookmark
      await db
        .delete(schema.bookmarks)
        .where(and(eq(schema.bookmarks.userId, user.id), eq(schema.bookmarks.postId, postId)));

      return { success: true, data: { bookmarked: false } };
    } else {
      // Add bookmark
      // If no folder specified, use user's default folder
      let targetFolderId = folderId;

      if (!targetFolderId) {
        const defaultFolder = await db
          .select()
          .from(schema.bookmarkFolders)
          .where(
            and(
              eq(schema.bookmarkFolders.userId, user.id),
              eq(schema.bookmarkFolders.isDefault, true)
            )
          )
          .limit(1);

        targetFolderId = defaultFolder[0]?.id;
      }

      await db.insert(schema.bookmarks).values({
        userId: user.id,
        postId,
        folderId: targetFolderId,
      });

      return { success: true, data: { bookmarked: true } };
    }
  } catch (error) {
    console.error('Failed to toggle bookmark:', error);
    return {
      success: false,
      error: 'Failed to update bookmark. Please try again.',
    };
  }
}

export async function getBookmarkStatus(postId: string): Promise<boolean> {
  const user = await getUser();

  if (!user) return false;

  const existing = await db
    .select()
    .from(schema.bookmarks)
    .where(and(eq(schema.bookmarks.userId, user.id), eq(schema.bookmarks.postId, postId)))
    .limit(1);

  return existing.length > 0;
}

export async function getBookmarkStatuses(postIds: string[]): Promise<Record<string, boolean>> {
  const user = await getUser();

  if (!user || postIds.length === 0) {
    return {};
  }

  const bookmarks = await db
    .select({ postId: schema.bookmarks.postId })
    .from(schema.bookmarks)
    .where(eq(schema.bookmarks.userId, user.id));

  const bookmarkedPostIds = new Set(bookmarks.map((b) => b.postId));

  return postIds.reduce((acc, id) => {
    acc[id] = bookmarkedPostIds.has(id);
    return acc;
  }, {} as Record<string, boolean>);
}

// ============================================================================
// BOOKMARK FOLDERS
// ============================================================================

export async function getBookmarkFolders(): Promise<
  ActionResult<{ folders: schema.BookmarkFolder[] }>
> {
  const user = await getUser();

  if (!user) {
    return {
      success: false,
      error: 'You must be logged in to view bookmark folders',
    };
  }

  try {
    const folders = await db
      .select()
      .from(schema.bookmarkFolders)
      .where(eq(schema.bookmarkFolders.userId, user.id));

    return { success: true, data: { folders } };
  } catch (error) {
    console.error('Failed to get bookmark folders:', error);
    return {
      success: false,
      error: 'Failed to load bookmark folders',
    };
  }
}

export async function createBookmarkFolder(
  name: string
): Promise<ActionResult<{ folder: schema.BookmarkFolder }>> {
  const user = await getUser();

  if (!user) {
    return {
      success: false,
      error: 'You must be logged in to create folders',
    };
  }

  if (!name || name.trim().length === 0) {
    return {
      success: false,
      error: 'Folder name is required',
    };
  }

  try {
    const [folder] = await db
      .insert(schema.bookmarkFolders)
      .values({
        userId: user.id,
        name: name.trim(),
        isDefault: false,
      })
      .returning();

    return { success: true, data: { folder } };
  } catch (error) {
    console.error('Failed to create bookmark folder:', error);
    return {
      success: false,
      error: 'Failed to create folder',
    };
  }
}

export async function moveBookmarkToFolder(
  postId: string,
  folderId: string | null
): Promise<ActionResult<void>> {
  const user = await getUser();

  if (!user) {
    return {
      success: false,
      error: 'You must be logged in',
    };
  }

  try {
    await db
      .update(schema.bookmarks)
      .set({ folderId })
      .where(and(eq(schema.bookmarks.userId, user.id), eq(schema.bookmarks.postId, postId)));

    return { success: true, data: undefined };
  } catch (error) {
    console.error('Failed to move bookmark:', error);
    return {
      success: false,
      error: 'Failed to move bookmark',
    };
  }
}
