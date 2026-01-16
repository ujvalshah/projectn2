'use server';

import { db } from '@/db';
import * as schema from '@/db/schema';
import { eq, desc, and, isNull, sql } from 'drizzle-orm';
import { getUser } from '@/lib/supabase/server';
import { ActionResult } from '@/lib/errors';
import { updateUserProfileSchema } from '@/lib/validators';
import type { UserProfile, FeedPost, MediaMetadata } from '@/lib/types';

export async function getUserProfile(username: string): Promise<UserProfile | null> {
  const results = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      email: schema.users.email,
      fullName: schema.users.fullName,
      avatarUrl: schema.users.avatarUrl,
      bio: schema.users.bio,
      slug: schema.users.slug,
      role: schema.users.role,
      themePreference: schema.users.themePreference,
      createdAt: schema.users.createdAt,
      stats: {
        reputationScore: schema.userStats.reputationScore,
        followersCount: schema.userStats.followersCount,
        followingCount: schema.userStats.followingCount,
        postsCount: schema.userStats.postsCount,
      },
    })
    .from(schema.users)
    .leftJoin(schema.userStats, eq(schema.users.id, schema.userStats.userId))
    .where(and(eq(schema.users.username, username), isNull(schema.users.deletedAt)))
    .limit(1);

  if (results.length === 0) return null;

  const user = results[0];

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    slug: user.slug,
    role: user.role,
    themePreference: user.themePreference ?? 'light',
    createdAt: user.createdAt,
    stats: {
      reputationScore: user.stats?.reputationScore ?? 0,
      followersCount: user.stats?.followersCount ?? 0,
      followingCount: user.stats?.followingCount ?? 0,
      postsCount: user.stats?.postsCount ?? 0,
    },
  };
}

export async function getUserPosts(
  userId: string,
  cursor?: string
): Promise<{ posts: FeedPost[]; nextCursor: string | null }> {
  const currentUser = await getUser();
  const cursorDate = cursor ? new Date(cursor) : null;
  const PAGE_SIZE = 20;

  const conditions = [eq(schema.posts.userId, userId), isNull(schema.posts.deletedAt)];
  if (cursorDate) {
    conditions.push(sql`${schema.posts.createdAt} < ${cursorDate}`);
  }

  const postsWithRelations = await db
    .select({
      id: schema.posts.id,
      title: schema.posts.title,
      contentText: schema.posts.contentText,
      slug: schema.posts.slug,
      mediaMetadata: schema.posts.mediaMetadata,
      primaryUrl: schema.posts.primaryUrl,
      status: schema.posts.status,
      visibility: schema.posts.visibility,
      createdAt: schema.posts.createdAt,
      user: {
        id: schema.users.id,
        username: schema.users.username,
        fullName: schema.users.fullName,
        avatarUrl: schema.users.avatarUrl,
        slug: schema.users.slug,
      },
      stats: {
        likesCount: schema.postStats.likesCount,
        bookmarksCount: schema.postStats.bookmarksCount,
        viewsCount: schema.postStats.viewsCount,
        hotScore: schema.postStats.hotScore,
      },
    })
    .from(schema.posts)
    .innerJoin(schema.users, eq(schema.posts.userId, schema.users.id))
    .leftJoin(schema.postStats, eq(schema.posts.id, schema.postStats.postId))
    .where(and(...conditions))
    .orderBy(desc(schema.posts.createdAt))
    .limit(PAGE_SIZE + 1);

  const hasMore = postsWithRelations.length > PAGE_SIZE;
  const posts = hasMore ? postsWithRelations.slice(0, -1) : postsWithRelations;

  const nextCursor =
    hasMore && posts.length > 0 ? posts[posts.length - 1].createdAt.toISOString() : null;

  // Get tags
  const postIds = posts.map((p) => p.id);
  let postTagsMap: Record<string, { id: string; name: string; slug: string }[]> = {};

  if (postIds.length > 0) {
    const postTags = await db
      .select({
        postId: schema.postTags.postId,
        tagId: schema.tags.id,
        tagName: schema.tags.name,
        tagSlug: schema.tags.slug,
      })
      .from(schema.postTags)
      .innerJoin(schema.tags, eq(schema.postTags.tagId, schema.tags.id))
      .where(sql`${schema.postTags.postId} IN (${sql.join(postIds.map((id) => sql`${id}`), sql`, `)})`);

    postTagsMap = postTags.reduce((acc, pt) => {
      if (!acc[pt.postId]) acc[pt.postId] = [];
      acc[pt.postId].push({ id: pt.tagId, name: pt.tagName, slug: pt.tagSlug });
      return acc;
    }, {} as Record<string, { id: string; name: string; slug: string }[]>);
  }

  // Get like/bookmark statuses
  let likedPostIds = new Set<string>();
  let bookmarkedPostIds = new Set<string>();

  if (currentUser && postIds.length > 0) {
    const [likes, bookmarks] = await Promise.all([
      db
        .select({ postId: schema.likes.postId })
        .from(schema.likes)
        .where(
          and(
            eq(schema.likes.userId, currentUser.id),
            sql`${schema.likes.postId} IN (${sql.join(postIds.map((id) => sql`${id}`), sql`, `)})`
          )
        ),
      db
        .select({ postId: schema.bookmarks.postId })
        .from(schema.bookmarks)
        .where(
          and(
            eq(schema.bookmarks.userId, currentUser.id),
            sql`${schema.bookmarks.postId} IN (${sql.join(postIds.map((id) => sql`${id}`), sql`, `)})`
          )
        ),
    ]);

    likedPostIds = new Set(likes.map((l) => l.postId));
    bookmarkedPostIds = new Set(bookmarks.map((b) => b.postId));
  }

  const feedPosts: FeedPost[] = posts.map((post) => ({
    id: post.id,
    title: post.title,
    contentText: post.contentText,
    slug: post.slug,
    mediaMetadata: post.mediaMetadata as MediaMetadata,
    primaryUrl: post.primaryUrl,
    status: post.status,
    visibility: post.visibility,
    createdAt: post.createdAt,
    user: post.user,
    stats: {
      likesCount: post.stats?.likesCount ?? 0,
      bookmarksCount: post.stats?.bookmarksCount ?? 0,
      viewsCount: post.stats?.viewsCount ?? 0,
      hotScore: post.stats?.hotScore ?? 0,
    },
    tags: postTagsMap[post.id] ?? [],
    isLiked: likedPostIds.has(post.id),
    isBookmarked: bookmarkedPostIds.has(post.id),
  }));

  return { posts: feedPosts, nextCursor };
}

export async function updateProfile(
  input: Record<string, unknown>
): Promise<ActionResult<{ user: schema.User }>> {
  const currentUser = await getUser();

  if (!currentUser) {
    return {
      success: false,
      error: 'You must be logged in to update your profile',
    };
  }

  const validation = updateUserProfileSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message || 'Invalid input',
    };
  }

  const { username, fullName, bio, avatarUrl } = validation.data;

  try {
    // Check if username is taken (if changing)
    if (username) {
      const existing = await db
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(and(eq(schema.users.username, username), sql`${schema.users.id} != ${currentUser.id}`))
        .limit(1);

      if (existing.length > 0) {
        return {
          success: false,
          error: 'Username is already taken',
        };
      }
    }

    const updateData: Partial<schema.User> = {};
    if (username) updateData.username = username;
    if (fullName !== undefined) updateData.fullName = fullName;
    if (bio !== undefined) updateData.bio = bio;
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl || null;
    updateData.updatedAt = new Date();

    const [updatedUser] = await db
      .update(schema.users)
      .set(updateData)
      .where(eq(schema.users.id, currentUser.id))
      .returning();

    return { success: true, data: { user: updatedUser } };
  } catch (error) {
    console.error('Failed to update profile:', error);
    return {
      success: false,
      error: 'Failed to update profile',
    };
  }
}

export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  const user = await getUser();
  if (!user) return null;

  // Get the user from our database
  const results = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      email: schema.users.email,
      fullName: schema.users.fullName,
      avatarUrl: schema.users.avatarUrl,
      bio: schema.users.bio,
      slug: schema.users.slug,
      role: schema.users.role,
      themePreference: schema.users.themePreference,
      createdAt: schema.users.createdAt,
      stats: {
        reputationScore: schema.userStats.reputationScore,
        followersCount: schema.userStats.followersCount,
        followingCount: schema.userStats.followingCount,
        postsCount: schema.userStats.postsCount,
      },
    })
    .from(schema.users)
    .leftJoin(schema.userStats, eq(schema.users.id, schema.userStats.userId))
    .where(eq(schema.users.id, user.id))
    .limit(1);

  if (results.length === 0) return null;

  const dbUser = results[0];

  return {
    id: dbUser.id,
    username: dbUser.username,
    email: dbUser.email,
    fullName: dbUser.fullName,
    avatarUrl: dbUser.avatarUrl,
    bio: dbUser.bio,
    slug: dbUser.slug,
    role: dbUser.role,
    themePreference: dbUser.themePreference ?? 'light',
    createdAt: dbUser.createdAt,
    stats: {
      reputationScore: dbUser.stats?.reputationScore ?? 0,
      followersCount: dbUser.stats?.followersCount ?? 0,
      followingCount: dbUser.stats?.followingCount ?? 0,
      postsCount: dbUser.stats?.postsCount ?? 0,
    },
  };
}
