'use server';

import { db } from '@/db';
import * as schema from '@/db/schema';
import { eq, or, ilike, and, isNull, desc, sql } from 'drizzle-orm';
import { getUser } from '@/lib/supabase/server';
import type { FeedPost, MediaMetadata } from '@/lib/types';

export type SearchType = 'posts' | 'users' | 'tags' | 'all';

export type SearchResults = {
  posts: FeedPost[];
  users: Array<{
    id: string;
    username: string;
    fullName: string | null;
    avatarUrl: string | null;
    bio: string | null;
    postsCount: number;
  }>;
  tags: Array<{
    id: string;
    name: string;
    slug: string;
    postsCount: number;
  }>;
};

export async function search(
  query: string,
  type: SearchType = 'all'
): Promise<SearchResults> {
  if (!query.trim()) {
    return { posts: [], users: [], tags: [] };
  }

  const currentUser = await getUser();
  const searchTerm = `%${query.trim()}%`;

  const results: SearchResults = { posts: [], users: [], tags: [] };

  // Search posts
  if (type === 'all' || type === 'posts') {
    const postsResult = await searchPosts(query, searchTerm, currentUser?.id);
    results.posts = postsResult;
  }

  // Search users
  if (type === 'all' || type === 'users') {
    const usersResult = await searchUsers(searchTerm);
    results.users = usersResult;
  }

  // Search tags
  if (type === 'all' || type === 'tags') {
    const tagsResult = await searchTags(searchTerm);
    results.tags = tagsResult;
  }

  return results;
}

async function searchPosts(
  query: string,
  searchTerm: string,
  currentUserId?: string
): Promise<FeedPost[]> {
  const LIMIT = 20;

  // First try full-text search, then fall back to ILIKE
  const posts = await db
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
    .where(
      and(
        isNull(schema.posts.deletedAt),
        eq(schema.posts.visibility, 'public'),
        eq(schema.posts.status, 'published'),
        or(
          ilike(schema.posts.title, searchTerm),
          ilike(schema.posts.contentText, searchTerm)
        )
      )
    )
    .orderBy(desc(schema.postStats.hotScore))
    .limit(LIMIT);

  // Get tags for posts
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

    postTagsMap = postTags.reduce(
      (acc, pt) => {
        if (!acc[pt.postId]) acc[pt.postId] = [];
        acc[pt.postId].push({ id: pt.tagId, name: pt.tagName, slug: pt.tagSlug });
        return acc;
      },
      {} as Record<string, { id: string; name: string; slug: string }[]>
    );
  }

  // Get like/bookmark statuses
  let likedPostIds = new Set<string>();
  let bookmarkedPostIds = new Set<string>();

  if (currentUserId && postIds.length > 0) {
    const [likes, bookmarks] = await Promise.all([
      db
        .select({ postId: schema.likes.postId })
        .from(schema.likes)
        .where(
          and(
            eq(schema.likes.userId, currentUserId),
            sql`${schema.likes.postId} IN (${sql.join(postIds.map((id) => sql`${id}`), sql`, `)})`
          )
        ),
      db
        .select({ postId: schema.bookmarks.postId })
        .from(schema.bookmarks)
        .where(
          and(
            eq(schema.bookmarks.userId, currentUserId),
            sql`${schema.bookmarks.postId} IN (${sql.join(postIds.map((id) => sql`${id}`), sql`, `)})`
          )
        ),
    ]);

    likedPostIds = new Set(likes.map((l) => l.postId));
    bookmarkedPostIds = new Set(bookmarks.map((b) => b.postId));
  }

  return posts.map((post) => ({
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
}

async function searchUsers(
  searchTerm: string
): Promise<SearchResults['users']> {
  const LIMIT = 10;

  const users = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      fullName: schema.users.fullName,
      avatarUrl: schema.users.avatarUrl,
      bio: schema.users.bio,
      postsCount: schema.userStats.postsCount,
    })
    .from(schema.users)
    .leftJoin(schema.userStats, eq(schema.users.id, schema.userStats.userId))
    .where(
      and(
        isNull(schema.users.deletedAt),
        or(
          ilike(schema.users.username, searchTerm),
          ilike(schema.users.fullName, searchTerm)
        )
      )
    )
    .orderBy(desc(schema.userStats.postsCount))
    .limit(LIMIT);

  return users.map((u) => ({
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    postsCount: u.postsCount ?? 0,
  }));
}

async function searchTags(searchTerm: string): Promise<SearchResults['tags']> {
  const LIMIT = 10;

  const tags = await db
    .select({
      id: schema.tags.id,
      name: schema.tags.name,
      slug: schema.tags.slug,
    })
    .from(schema.tags)
    .where(ilike(schema.tags.name, searchTerm))
    .limit(LIMIT);

  // Get post counts for each tag
  if (tags.length === 0) return [];

  const tagIds = tags.map((t) => t.id);
  const tagCounts = await db
    .select({
      tagId: schema.postTags.tagId,
      count: sql<number>`count(*)`.as('count'),
    })
    .from(schema.postTags)
    .innerJoin(
      schema.posts,
      and(eq(schema.postTags.postId, schema.posts.id), isNull(schema.posts.deletedAt))
    )
    .where(sql`${schema.postTags.tagId} IN (${sql.join(tagIds.map((id) => sql`${id}`), sql`, `)})`)
    .groupBy(schema.postTags.tagId);

  const countMap = new Map(tagCounts.map((tc) => [tc.tagId, Number(tc.count)]));

  return tags
    .map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      postsCount: countMap.get(t.id) ?? 0,
    }))
    .sort((a, b) => b.postsCount - a.postsCount);
}
