'use server';

import { db } from '@/db';
import * as schema from '@/db/schema';
import { desc, eq, lt, and, isNull, sql } from 'drizzle-orm';
import { getUser } from '@/lib/supabase/server';
import type { FeedPost, MediaMetadata } from '@/lib/types';

const FEED_PAGE_SIZE = 20;

export type FeedResponse = {
  posts: FeedPost[];
  nextCursor: string | null;
};

export async function getFeed(cursor?: string): Promise<FeedResponse> {
  const user = await getUser();
  
  // Cursor can be hot_score (for trending) or createdAt (for recent)
  // For hot_score sorting, cursor is the hot_score value
  const cursorHotScore = cursor && !isNaN(parseFloat(cursor)) ? parseFloat(cursor) : null;

  // Base conditions: public visibility, published status, not deleted
  const conditions = [
    eq(schema.posts.visibility, 'public'),
    eq(schema.posts.status, 'published'),
    isNull(schema.posts.deletedAt),
  ];

  // For cursor pagination with hot_score, filter by posts with lower hot_score
  if (cursorHotScore !== null) {
    conditions.push(
      sql`COALESCE(${schema.postStats.hotScore}, (${schema.postStats.likesCount} + 1) / POWER(EXTRACT(EPOCH FROM (now() - ${schema.posts.createdAt}))/3600 + 2, 1.8)) < ${cursorHotScore}`
    );
  }

  const postsWithRelations = await db
    .select({
      id: schema.posts.id,
      userId: schema.posts.userId,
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
    // Sort by hot_score DESC with fallback calculation (per spec Section 4.A)
    .orderBy(
      sql`COALESCE(${schema.postStats.hotScore}, (${schema.postStats.likesCount} + 1) / POWER(EXTRACT(EPOCH FROM (now() - ${schema.posts.createdAt}))/3600 + 2, 1.8)) DESC`
    )
    .limit(FEED_PAGE_SIZE + 1);

  const hasMore = postsWithRelations.length > FEED_PAGE_SIZE;
  const posts = hasMore ? postsWithRelations.slice(0, -1) : postsWithRelations;

  // Calculate hot_score for cursor pagination (use calculated value if hotScore is null)
  const nextCursor = hasMore && posts.length > 0
    ? (() => {
        const lastPost = posts[posts.length - 1];
        const lastHotScore = lastPost.stats?.hotScore ?? 0;
        
        // If hotScore is 0 or null, calculate it on-the-fly
        if (lastHotScore === 0) {
          const hoursSinceCreation = (Date.now() - lastPost.createdAt.getTime()) / (1000 * 60 * 60);
          const calculatedScore = (lastPost.stats?.likesCount ?? 0 + 1) / Math.pow(hoursSinceCreation + 2, 1.8);
          return calculatedScore.toString();
        }
        
        return lastHotScore.toString();
      })()
    : null;

  // Get tags for all posts in a single query
  const postIds = posts.map(p => p.id);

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
      .where(sql`${schema.postTags.postId} IN (${sql.join(postIds.map(id => sql`${id}`), sql`, `)})`);

    postTagsMap = postTags.reduce((acc, pt) => {
      if (!acc[pt.postId]) {
        acc[pt.postId] = [];
      }
      acc[pt.postId].push({
        id: pt.tagId,
        name: pt.tagName,
        slug: pt.tagSlug,
      });
      return acc;
    }, {} as Record<string, { id: string; name: string; slug: string }[]>);
  }

  // Get like/bookmark statuses for current user
  let likedPostIds = new Set<string>();
  let bookmarkedPostIds = new Set<string>();

  if (user && postIds.length > 0) {
    const [likes, bookmarks] = await Promise.all([
      db
        .select({ postId: schema.likes.postId })
        .from(schema.likes)
        .where(
          and(
            eq(schema.likes.userId, user.id),
            sql`${schema.likes.postId} IN (${sql.join(postIds.map(id => sql`${id}`), sql`, `)})`
          )
        ),
      db
        .select({ postId: schema.bookmarks.postId })
        .from(schema.bookmarks)
        .where(
          and(
            eq(schema.bookmarks.userId, user.id),
            sql`${schema.bookmarks.postId} IN (${sql.join(postIds.map(id => sql`${id}`), sql`, `)})`
          )
        ),
    ]);

    likedPostIds = new Set(likes.map((l) => l.postId));
    bookmarkedPostIds = new Set(bookmarks.map((b) => b.postId));
  }

  const feedPosts: FeedPost[] = posts.map(post => ({
    id: post.id,
    title: post.title,
    contentText: post.contentText,
    slug: post.slug,
    mediaMetadata: post.mediaMetadata as MediaMetadata,
    primaryUrl: post.primaryUrl,
    status: post.status,
    visibility: post.visibility,
    createdAt: post.createdAt,
    user: {
      id: post.user.id,
      username: post.user.username,
      fullName: post.user.fullName,
      avatarUrl: post.user.avatarUrl,
      slug: post.user.slug,
    },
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

export async function getPostBySlug(slug: string): Promise<FeedPost | null> {
  const results = await db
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
    .where(and(eq(schema.posts.slug, slug), isNull(schema.posts.deletedAt)))
    .limit(1);

  if (results.length === 0) return null;

  const post = results[0];

  // Get tags
  const postTags = await db
    .select({
      tagId: schema.tags.id,
      tagName: schema.tags.name,
      tagSlug: schema.tags.slug,
    })
    .from(schema.postTags)
    .innerJoin(schema.tags, eq(schema.postTags.tagId, schema.tags.id))
    .where(eq(schema.postTags.postId, post.id));

  return {
    id: post.id,
    title: post.title,
    contentText: post.contentText,
    slug: post.slug,
    mediaMetadata: post.mediaMetadata as MediaMetadata,
    primaryUrl: post.primaryUrl,
    status: post.status,
    visibility: post.visibility,
    createdAt: post.createdAt,
    user: {
      id: post.user.id,
      username: post.user.username,
      fullName: post.user.fullName,
      avatarUrl: post.user.avatarUrl,
      slug: post.user.slug,
    },
    stats: {
      likesCount: post.stats?.likesCount ?? 0,
      bookmarksCount: post.stats?.bookmarksCount ?? 0,
      viewsCount: post.stats?.viewsCount ?? 0,
      hotScore: post.stats?.hotScore ?? 0,
    },
    tags: postTags.map(t => ({
      id: t.tagId,
      name: t.tagName,
      slug: t.tagSlug,
    })),
  };
}
