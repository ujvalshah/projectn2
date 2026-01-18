/**
 * Centralized Cache Invalidation Utility
 * 
 * This module provides a single source of truth for cache invalidation patterns.
 * 
 * NOTE: Since TanStack Query's QueryClient is client-side only, these functions
 * are designed to be used from client components and hooks. Server actions should
 * use `revalidatePath()` for Next.js cache invalidation.
 * 
 * Usage in client components:
 * ```typescript
 * import { invalidateFeeds } from '@/lib/cache';
 * import { useQueryClient } from '@tanstack/react-query';
 * 
 * const queryClient = useQueryClient();
 * invalidateFeeds.all(queryClient);
 * ```
 */

import type { QueryClient } from '@tanstack/react-query';

/**
 * Cache invalidation functions for feed queries.
 * 
 * These functions match the cache key structure used in query components:
 * - Feed: ['feed']
 * - Community feed: ['feed', communityId]
 * - User posts: ['user-posts', userId]
 */
export const invalidateFeeds = {
  /**
   * Invalidate the global feed cache.
   */
  global: (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['feed'] });
  },

  /**
   * Invalidate a specific community's feed cache.
   */
  community: (queryClient: QueryClient, communityId: string) => {
    queryClient.invalidateQueries({ queryKey: ['feed', communityId] });
  },

  /**
   * Invalidate a specific user's posts cache.
   */
  user: (queryClient: QueryClient, userId: string) => {
    queryClient.invalidateQueries({ queryKey: ['user-posts', userId] });
  },

  /**
   * Invalidate all feed-related caches (global, community, and user feeds).
   */
  all: (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['feed'] });
    queryClient.invalidateQueries({ queryKey: ['user-posts'] });
  },
};

/**
 * Cache invalidation functions for individual post queries.
 */
export const invalidatePosts = {
  /**
   * Invalidate a specific post's cache.
   */
  post: (queryClient: QueryClient, postId: string) => {
    queryClient.invalidateQueries({ queryKey: ['post', postId] });
  },

  /**
   * Invalidate all post caches.
   */
  all: (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['post'] });
  },
};

/**
 * Cache invalidation functions for user profile queries.
 */
export const invalidateUsers = {
  /**
   * Invalidate a specific user's profile cache.
   */
  user: (queryClient: QueryClient, userId: string) => {
    queryClient.invalidateQueries({ queryKey: ['user', userId] });
  },

  /**
   * Invalidate all user profile caches.
   */
  all: (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['user'] });
  },
};

/**
 * Cache invalidation functions for search queries.
 */
export const invalidateSearch = {
  /**
   * Invalidate search results for a specific query and type.
   */
  search: (
    queryClient: QueryClient,
    query: string,
    type: 'posts' | 'users' | 'tags' | 'all'
  ) => {
    queryClient.invalidateQueries({ queryKey: ['search', type, query] });
  },

  /**
   * Invalidate all search result caches.
   */
  all: (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['search'] });
  },
};

/**
 * Cache invalidation functions for community queries.
 */
export const invalidateCommunities = {
  /**
   * Invalidate a specific community's cache.
   */
  community: (queryClient: QueryClient, communityId: string) => {
    queryClient.invalidateQueries({ queryKey: ['community', communityId] });
  },

  /**
   * Invalidate all community caches.
   */
  all: (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['community'] });
  },
};
