'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toggleLike, toggleBookmark } from '@/actions/interactions';
import { toast } from 'sonner';
import type { FeedResponse } from '@/actions/feed';
import type { InfiniteData } from '@tanstack/react-query';

export function useToggleLike() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId, currentlyLiked }: { postId: string; currentlyLiked: boolean }) => {
      const result = await toggleLike(postId);
      if (!result.success) {
        throw new Error(result.error);
      }
      return result.data;
    },
    onMutate: async ({ postId, currentlyLiked }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['feed'] });

      // Snapshot the previous value
      const previousData = queryClient.getQueryData<InfiniteData<FeedResponse>>(['feed']);

      // Optimistically update the feed
      queryClient.setQueryData<InfiniteData<FeedResponse>>(['feed'], (old) => {
        if (!old) return old;

        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            posts: page.posts.map((post) => {
              if (post.id === postId) {
                return {
                  ...post,
                  isLiked: !currentlyLiked,
                  stats: {
                    ...post.stats,
                    likesCount: post.stats.likesCount + (currentlyLiked ? -1 : 1),
                  },
                };
              }
              return post;
            }),
          })),
        };
      });

      return { previousData };
    },
    onError: (err, variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        queryClient.setQueryData(['feed'], context.previousData);
      }
      toast.error(err instanceof Error ? err.message : 'Failed to update like');
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });
}

export function useToggleBookmark() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      postId,
      currentlyBookmarked,
      folderId,
    }: {
      postId: string;
      currentlyBookmarked: boolean;
      folderId?: string;
    }) => {
      const result = await toggleBookmark(postId, folderId);
      if (!result.success) {
        throw new Error(result.error);
      }
      return result.data;
    },
    onMutate: async ({ postId, currentlyBookmarked }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['feed'] });

      // Snapshot the previous value
      const previousData = queryClient.getQueryData<InfiniteData<FeedResponse>>(['feed']);

      // Optimistically update the feed
      queryClient.setQueryData<InfiniteData<FeedResponse>>(['feed'], (old) => {
        if (!old) return old;

        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            posts: page.posts.map((post) => {
              if (post.id === postId) {
                return {
                  ...post,
                  isBookmarked: !currentlyBookmarked,
                  stats: {
                    ...post.stats,
                    bookmarksCount: post.stats.bookmarksCount + (currentlyBookmarked ? -1 : 1),
                  },
                };
              }
              return post;
            }),
          })),
        };
      });

      return { previousData };
    },
    onError: (err, variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        queryClient.setQueryData(['feed'], context.previousData);
      }
      toast.error(err instanceof Error ? err.message : 'Failed to update bookmark');
    },
    onSuccess: (data) => {
      if (data?.bookmarked) {
        toast.success('Saved to bookmarks');
      } else {
        toast.success('Removed from bookmarks');
      }
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });
}
