'use server';

import { db } from '@/db';
import * as schema from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { getUser } from '@/lib/supabase/server';
import { ActionResult } from '@/lib/errors';
import { generateUniqueSlug } from '@/lib/utils';
import { createPostSchema } from '@/lib/validators';
import type { MediaMetadata } from '@/lib/types';
import { revalidatePath } from 'next/cache';

export type CreatePostInput = {
  title: string;
  contentText?: string;
  primaryUrl?: string;
  mediaMetadata?: MediaMetadata;
  tagIds?: string[];
  communityIds?: string[];
  visibility?: 'public' | 'unlisted' | 'private';
};

export async function createPost(
  input: CreatePostInput
): Promise<ActionResult<{ postId: string; slug: string }>> {
  const user = await getUser();

  if (!user) {
    return {
      success: false,
      error: 'You must be logged in to create a post',
    };
  }

  // Validate input
  const validation = createPostSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message || 'Invalid input',
    };
  }

  const { title, contentText, primaryUrl, mediaMetadata, tagIds, communityIds, visibility } =
    validation.data;

  try {
    // Generate unique slug
    const slug = await generateUniqueSlug(title, async (testSlug) => {
      const existing = await db
        .select({ id: schema.posts.id })
        .from(schema.posts)
        .where(eq(schema.posts.slug, testSlug))
        .limit(1);
      return existing.length > 0;
    });

    // Create the post
    const [post] = await db
      .insert(schema.posts)
      .values({
        userId: user.id,
        title,
        contentText: contentText || null,
        primaryUrl: primaryUrl || null,
        slug,
        mediaMetadata: mediaMetadata || [],
        visibility: visibility || 'public',
        status: 'published',
      })
      .returning();

    // Add tags if provided
    if (tagIds && tagIds.length > 0) {
      await db.insert(schema.postTags).values(
        tagIds.map((tagId) => ({
          postId: post.id,
          tagId,
        }))
      );
    }

    // Add to communities if provided
    if (communityIds && communityIds.length > 0) {
      // Check which communities are moderated
      const communitySettings = await db
        .select({ id: schema.communities.id, isModerated: schema.communities.isModerated })
        .from(schema.communities)
        .where(sql`${schema.communities.id} IN (${sql.join(communityIds.map((id) => sql`${id}`), sql`, `)})`);

      const moderatedMap = new Map(communitySettings.map((c) => [c.id, c.isModerated]));

      await db.insert(schema.communityPosts).values(
        communityIds.map((communityId) => ({
          postId: post.id,
          communityId,
          // Auto-approve if community is not moderated, otherwise pending
          status: moderatedMap.get(communityId) ? 'pending' : 'approved',
        }))
      );
    }

    // Update user's post count
    await db
      .update(schema.userStats)
      .set({
        postsCount: sql`${schema.userStats.postsCount} + 1`,
      })
      .where(eq(schema.userStats.userId, user.id));

    revalidatePath('/feed');

    return {
      success: true,
      data: { postId: post.id, slug: post.slug },
    };
  } catch (error) {
    console.error('Failed to create post:', error);
    return {
      success: false,
      error: 'Failed to create post. Please try again.',
    };
  }
}

export async function deletePost(postId: string): Promise<ActionResult<void>> {
  const user = await getUser();

  if (!user) {
    return {
      success: false,
      error: 'You must be logged in to delete a post',
    };
  }

  try {
    // Verify ownership
    const [post] = await db
      .select()
      .from(schema.posts)
      .where(eq(schema.posts.id, postId))
      .limit(1);

    if (!post) {
      return {
        success: false,
        error: 'Post not found',
      };
    }

    if (post.userId !== user.id) {
      return {
        success: false,
        error: 'You can only delete your own posts',
      };
    }

    // Soft delete
    await db
      .update(schema.posts)
      .set({ deletedAt: new Date() })
      .where(eq(schema.posts.id, postId));

    // Update user's post count
    await db
      .update(schema.userStats)
      .set({
        postsCount: sql`GREATEST(${schema.userStats.postsCount} - 1, 0)`,
      })
      .where(eq(schema.userStats.userId, user.id));

    revalidatePath('/feed');

    return { success: true, data: undefined };
  } catch (error) {
    console.error('Failed to delete post:', error);
    return {
      success: false,
      error: 'Failed to delete post. Please try again.',
    };
  }
}

export async function getTags(): Promise<schema.Tag[]> {
  return db.select().from(schema.tags).orderBy(schema.tags.name);
}

export async function getCommunities(): Promise<schema.Community[]> {
  return db.select().from(schema.communities).orderBy(schema.communities.name);
}
