'use server';

import { db } from '@/db';
import * as schema from '@/db/schema';
import { eq, and, desc, sql, isNull } from 'drizzle-orm';
import { getUser } from '@/lib/supabase/server';
import { ActionResult } from '@/lib/errors';
import { generateUniqueSlug } from '@/lib/utils';
import { revalidatePath } from 'next/cache';
import type { CollectionWithItems, FeedPost, MediaMetadata } from '@/lib/types';

export type CreateCollectionInput = {
  title: string;
  visibility?: 'public' | 'unlisted' | 'private';
};

export async function createCollection(
  input: CreateCollectionInput
): Promise<ActionResult<{ collectionId: string; slug: string }>> {
  const user = await getUser();

  if (!user) {
    return { success: false, error: 'You must be logged in to create a collection' };
  }

  if (!input.title.trim()) {
    return { success: false, error: 'Collection title is required' };
  }

  try {
    const slug = await generateUniqueSlug(input.title, async (testSlug) => {
      const existing = await db
        .select({ id: schema.collections.id })
        .from(schema.collections)
        .where(and(eq(schema.collections.userId, user.id), eq(schema.collections.slug, testSlug)))
        .limit(1);
      return existing.length > 0;
    });

    const [collection] = await db
      .insert(schema.collections)
      .values({
        userId: user.id,
        title: input.title.trim(),
        slug,
        visibility: input.visibility || 'public',
      })
      .returning();

    revalidatePath(`/profile/${user.id}`);

    return {
      success: true,
      data: { collectionId: collection.id, slug: collection.slug },
    };
  } catch (error) {
    console.error('Failed to create collection:', error);
    return { success: false, error: 'Failed to create collection' };
  }
}

export async function deleteCollection(collectionId: string): Promise<ActionResult<void>> {
  const user = await getUser();

  if (!user) {
    return { success: false, error: 'You must be logged in' };
  }

  try {
    // Verify ownership
    const [collection] = await db
      .select()
      .from(schema.collections)
      .where(eq(schema.collections.id, collectionId))
      .limit(1);

    if (!collection) {
      return { success: false, error: 'Collection not found' };
    }

    if (collection.userId !== user.id) {
      return { success: false, error: 'You can only delete your own collections' };
    }

    // Delete collection (cascade will delete items)
    await db.delete(schema.collections).where(eq(schema.collections.id, collectionId));

    revalidatePath(`/profile/${user.id}`);

    return { success: true, data: undefined };
  } catch (error) {
    console.error('Failed to delete collection:', error);
    return { success: false, error: 'Failed to delete collection' };
  }
}

export async function addToCollection(
  collectionId: string,
  postId: string
): Promise<ActionResult<void>> {
  const user = await getUser();

  if (!user) {
    return { success: false, error: 'You must be logged in' };
  }

  try {
    // Verify ownership
    const [collection] = await db
      .select()
      .from(schema.collections)
      .where(eq(schema.collections.id, collectionId))
      .limit(1);

    if (!collection) {
      return { success: false, error: 'Collection not found' };
    }

    if (collection.userId !== user.id) {
      return { success: false, error: 'You can only add to your own collections' };
    }

    // Check if already in collection
    const existing = await db
      .select()
      .from(schema.collectionItems)
      .where(
        and(
          eq(schema.collectionItems.collectionId, collectionId),
          eq(schema.collectionItems.postId, postId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return { success: false, error: 'Post already in this collection' };
    }

    // Get max sort order
    const [maxOrder] = await db
      .select({ maxOrder: sql<number>`COALESCE(MAX(${schema.collectionItems.sortOrder}), -1)` })
      .from(schema.collectionItems)
      .where(eq(schema.collectionItems.collectionId, collectionId));

    await db.insert(schema.collectionItems).values({
      collectionId,
      postId,
      sortOrder: (maxOrder?.maxOrder ?? -1) + 1,
    });

    revalidatePath(`/collections/${collection.slug}`);

    return { success: true, data: undefined };
  } catch (error) {
    console.error('Failed to add to collection:', error);
    return { success: false, error: 'Failed to add to collection' };
  }
}

export async function removeFromCollection(
  collectionId: string,
  postId: string
): Promise<ActionResult<void>> {
  const user = await getUser();

  if (!user) {
    return { success: false, error: 'You must be logged in' };
  }

  try {
    // Verify ownership
    const [collection] = await db
      .select()
      .from(schema.collections)
      .where(eq(schema.collections.id, collectionId))
      .limit(1);

    if (!collection) {
      return { success: false, error: 'Collection not found' };
    }

    if (collection.userId !== user.id) {
      return { success: false, error: 'You can only remove from your own collections' };
    }

    await db
      .delete(schema.collectionItems)
      .where(
        and(
          eq(schema.collectionItems.collectionId, collectionId),
          eq(schema.collectionItems.postId, postId)
        )
      );

    revalidatePath(`/collections/${collection.slug}`);

    return { success: true, data: undefined };
  } catch (error) {
    console.error('Failed to remove from collection:', error);
    return { success: false, error: 'Failed to remove from collection' };
  }
}

export async function getUserCollections(userId: string): Promise<CollectionWithItems[]> {
  const currentUser = await getUser();
  const isOwner = currentUser?.id === userId;

  // Build visibility filter
  const visibilityCondition = isOwner
    ? eq(schema.collections.userId, userId)
    : and(eq(schema.collections.userId, userId), eq(schema.collections.visibility, 'public'));

  const collections = await db
    .select({
      id: schema.collections.id,
      title: schema.collections.title,
      slug: schema.collections.slug,
      visibility: schema.collections.visibility,
      userId: schema.collections.userId,
    })
    .from(schema.collections)
    .where(visibilityCondition)
    .orderBy(desc(schema.collections.title));

  if (collections.length === 0) return [];

  // Get user info
  const [userInfo] = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      avatarUrl: schema.users.avatarUrl,
    })
    .from(schema.users)
    .where(eq(schema.users.id, userId));

  if (!userInfo) return [];

  // Get item counts and preview images for each collection
  const collectionIds = collections.map((c) => c.id);

  const itemCounts = await db
    .select({
      collectionId: schema.collectionItems.collectionId,
      count: sql<number>`count(*)`.as('count'),
    })
    .from(schema.collectionItems)
    .innerJoin(schema.posts, eq(schema.collectionItems.postId, schema.posts.id))
    .where(
      and(
        sql`${schema.collectionItems.collectionId} IN (${sql.join(collectionIds.map((id) => sql`${id}`), sql`, `)})`,
        isNull(schema.posts.deletedAt)
      )
    )
    .groupBy(schema.collectionItems.collectionId);

  const countMap = new Map(itemCounts.map((ic) => [ic.collectionId, Number(ic.count)]));

  // Get preview images (first 4 from each collection)
  const previewItems = await db
    .select({
      collectionId: schema.collectionItems.collectionId,
      mediaMetadata: schema.posts.mediaMetadata,
    })
    .from(schema.collectionItems)
    .innerJoin(schema.posts, eq(schema.collectionItems.postId, schema.posts.id))
    .where(
      and(
        sql`${schema.collectionItems.collectionId} IN (${sql.join(collectionIds.map((id) => sql`${id}`), sql`, `)})`,
        isNull(schema.posts.deletedAt)
      )
    )
    .orderBy(schema.collectionItems.sortOrder)
    .limit(40); // Get enough for all collections

  // Build preview images map
  const previewMap = new Map<string, string[]>();
  for (const item of previewItems) {
    const existing = previewMap.get(item.collectionId) || [];
    if (existing.length < 4) {
      const media = item.mediaMetadata as MediaMetadata;
      if (media && media.length > 0) {
        const firstMedia = media[0];
        if (firstMedia.type === 'image') {
          existing.push(firstMedia.url);
        } else if (firstMedia.type === 'youtube') {
          existing.push(firstMedia.thumbnailUrl);
        }
      }
      previewMap.set(item.collectionId, existing);
    }
  }

  return collections.map((c) => ({
    id: c.id,
    title: c.title,
    slug: c.slug,
    visibility: c.visibility,
    user: userInfo,
    itemCount: countMap.get(c.id) ?? 0,
    previewImages: previewMap.get(c.id) ?? [],
  }));
}

export async function getCollectionBySlug(
  username: string,
  slug: string
): Promise<CollectionWithItems | null> {
  const currentUser = await getUser();

  // Find user
  const [user] = await db
    .select({ id: schema.users.id, username: schema.users.username, avatarUrl: schema.users.avatarUrl })
    .from(schema.users)
    .where(eq(schema.users.username, username))
    .limit(1);

  if (!user) return null;

  const isOwner = currentUser?.id === user.id;

  // Find collection
  const [collection] = await db
    .select({
      id: schema.collections.id,
      title: schema.collections.title,
      slug: schema.collections.slug,
      visibility: schema.collections.visibility,
      userId: schema.collections.userId,
    })
    .from(schema.collections)
    .where(
      and(
        eq(schema.collections.userId, user.id),
        eq(schema.collections.slug, slug),
        isOwner ? undefined : eq(schema.collections.visibility, 'public')
      )
    )
    .limit(1);

  if (!collection) return null;

  // Get item count
  const [countResult] = await db
    .select({ count: sql<number>`count(*)`.as('count') })
    .from(schema.collectionItems)
    .innerJoin(schema.posts, eq(schema.collectionItems.postId, schema.posts.id))
    .where(
      and(eq(schema.collectionItems.collectionId, collection.id), isNull(schema.posts.deletedAt))
    );

  return {
    id: collection.id,
    title: collection.title,
    slug: collection.slug,
    visibility: collection.visibility,
    user,
    itemCount: Number(countResult?.count ?? 0),
    previewImages: [],
  };
}

export async function getCollectionPosts(
  collectionId: string,
  cursor?: string
): Promise<{ posts: FeedPost[]; nextCursor: string | null }> {
  const currentUser = await getUser();
  const cursorOrder = cursor ? parseInt(cursor, 10) : null;
  const PAGE_SIZE = 20;

  let conditions = [
    eq(schema.collectionItems.collectionId, collectionId),
    isNull(schema.posts.deletedAt),
  ];

  if (cursorOrder !== null) {
    conditions.push(sql`${schema.collectionItems.sortOrder} > ${cursorOrder}`);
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
      sortOrder: schema.collectionItems.sortOrder,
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
    .from(schema.collectionItems)
    .innerJoin(schema.posts, eq(schema.collectionItems.postId, schema.posts.id))
    .innerJoin(schema.users, eq(schema.posts.userId, schema.users.id))
    .leftJoin(schema.postStats, eq(schema.posts.id, schema.postStats.postId))
    .where(and(...conditions))
    .orderBy(schema.collectionItems.sortOrder)
    .limit(PAGE_SIZE + 1);

  const hasMore = postsWithRelations.length > PAGE_SIZE;
  const posts = hasMore ? postsWithRelations.slice(0, -1) : postsWithRelations;

  const nextCursor =
    hasMore && posts.length > 0 ? String(posts[posts.length - 1].sortOrder) : null;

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
      .where(
        sql`${schema.postTags.postId} IN (${sql.join(fetchedPostIds.map((id) => sql`${id}`), sql`, `)})`
      );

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

export async function getCurrentUserCollections(): Promise<
  Array<{ id: string; title: string; slug: string }>
> {
  const user = await getUser();

  if (!user) return [];

  return db
    .select({
      id: schema.collections.id,
      title: schema.collections.title,
      slug: schema.collections.slug,
    })
    .from(schema.collections)
    .where(eq(schema.collections.userId, user.id))
    .orderBy(schema.collections.title);
}
