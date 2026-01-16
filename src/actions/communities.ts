'use server';

import { db } from '@/db';
import * as schema from '@/db/schema';
import { eq, desc, and, isNull, sql } from 'drizzle-orm';
import { getUser } from '@/lib/supabase/server';
import { ActionResult } from '@/lib/errors';
import { generateSlug } from '@/lib/utils';
import type { CommunityWithStats, FeedPost, MediaMetadata } from '@/lib/types';

export async function getCommunities(): Promise<CommunityWithStats[]> {
  const communities = await db
    .select({
      id: schema.communities.id,
      name: schema.communities.name,
      slug: schema.communities.slug,
      description: schema.communities.description,
      isModerated: schema.communities.isModerated,
    })
    .from(schema.communities)
    .orderBy(schema.communities.name);

  // Get post counts for each community
  const communityIds = communities.map((c) => c.id);

  if (communityIds.length === 0) {
    return [];
  }

  const postCounts = await db
    .select({
      communityId: schema.communityPosts.communityId,
      count: sql<number>`count(*)`.as('count'),
    })
    .from(schema.communityPosts)
    .innerJoin(
      schema.posts,
      and(
        eq(schema.communityPosts.postId, schema.posts.id),
        isNull(schema.posts.deletedAt)
      )
    )
    .where(eq(schema.communityPosts.status, 'approved'))
    .groupBy(schema.communityPosts.communityId);

  const countMap = new Map(postCounts.map((pc) => [pc.communityId, Number(pc.count)]));

  return communities.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    isModerated: c.isModerated,
    postsCount: countMap.get(c.id) ?? 0,
  }));
}

export async function getCommunityBySlug(slug: string): Promise<CommunityWithStats | null> {
  const results = await db
    .select({
      id: schema.communities.id,
      name: schema.communities.name,
      slug: schema.communities.slug,
      description: schema.communities.description,
      isModerated: schema.communities.isModerated,
    })
    .from(schema.communities)
    .where(eq(schema.communities.slug, slug))
    .limit(1);

  if (results.length === 0) return null;

  const community = results[0];

  // Get post count (only approved posts)
  const [countResult] = await db
    .select({
      count: sql<number>`count(*)`.as('count'),
    })
    .from(schema.communityPosts)
    .innerJoin(
      schema.posts,
      and(
        eq(schema.communityPosts.postId, schema.posts.id),
        isNull(schema.posts.deletedAt)
      )
    )
    .where(
      and(
        eq(schema.communityPosts.communityId, community.id),
        eq(schema.communityPosts.status, 'approved')
      )
    );

  return {
    ...community,
    postsCount: Number(countResult?.count ?? 0),
  };
}

export async function getCommunityPosts(
  communityId: string,
  cursor?: string
): Promise<{ posts: FeedPost[]; nextCursor: string | null }> {
  const currentUser = await getUser();
  const cursorDate = cursor ? new Date(cursor) : null;
  const PAGE_SIZE = 20;

  // Get post IDs in this community (only approved posts)
  const communityPostIds = await db
    .select({ postId: schema.communityPosts.postId })
    .from(schema.communityPosts)
    .where(
      and(
        eq(schema.communityPosts.communityId, communityId),
        eq(schema.communityPosts.status, 'approved')
      )
    );

  const postIds = communityPostIds.map((cp) => cp.postId);

  if (postIds.length === 0) {
    return { posts: [], nextCursor: null };
  }

  let conditions = [
    sql`${schema.posts.id} IN (${sql.join(postIds.map((id) => sql`${id}`), sql`, `)})`,
    isNull(schema.posts.deletedAt),
  ];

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
  const fetchedPostIds = posts.map((p) => p.id);
  let postTagsMap: Record<string, { id: string; name: string; slug: string }[]> = {};

  if (fetchedPostIds.length > 0) {
    const postTags = await db
      .select({
        postId: schema.postTags.postId,
        tagId: schema.tags.id,
        tagName: schema.tags.name,
        tagSlug: schema.tags.slug,
      })
      .from(schema.postTags)
      .innerJoin(schema.tags, eq(schema.postTags.tagId, schema.tags.id))
      .where(sql`${schema.postTags.postId} IN (${sql.join(fetchedPostIds.map((id) => sql`${id}`), sql`, `)})`);

    postTagsMap = postTags.reduce((acc, pt) => {
      if (!acc[pt.postId]) acc[pt.postId] = [];
      acc[pt.postId].push({ id: pt.tagId, name: pt.tagName, slug: pt.tagSlug });
      return acc;
    }, {} as Record<string, { id: string; name: string; slug: string }[]>);
  }

  // Get like/bookmark statuses
  let likedPostIds = new Set<string>();
  let bookmarkedPostIds = new Set<string>();

  if (currentUser && fetchedPostIds.length > 0) {
    const [likes, bookmarks] = await Promise.all([
      db
        .select({ postId: schema.likes.postId })
        .from(schema.likes)
        .where(
          and(
            eq(schema.likes.userId, currentUser.id),
            sql`${schema.likes.postId} IN (${sql.join(fetchedPostIds.map((id) => sql`${id}`), sql`, `)})`
          )
        ),
      db
        .select({ postId: schema.bookmarks.postId })
        .from(schema.bookmarks)
        .where(
          and(
            eq(schema.bookmarks.userId, currentUser.id),
            sql`${schema.bookmarks.postId} IN (${sql.join(fetchedPostIds.map((id) => sql`${id}`), sql`, `)})`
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
