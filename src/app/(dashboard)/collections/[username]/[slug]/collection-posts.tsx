'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { getCollectionPosts } from '@/actions/collections';
import { NuggetCard, NuggetCardSkeleton } from '@/components/feed';
import { PostDetailDrawer } from '@/components/feed/post-detail-drawer';
import type { FeedPost } from '@/lib/types';
import { Loader2 } from 'lucide-react';

interface CollectionPostsProps {
  collectionId: string;
}

export function CollectionPosts({ collectionId }: CollectionPostsProps) {
  const [selectedPost, setSelectedPost] = useState<FeedPost | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useInfiniteQuery({
    queryKey: ['collectionPosts', collectionId],
    queryFn: async ({ pageParam }) => {
      return getCollectionPosts(collectionId, pageParam as string | undefined);
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 1000 * 60 * 5,
  });

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [target] = entries;
      if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage]
  );

  useEffect(() => {
    const element = loadMoreRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(handleObserver, {
      root: null,
      rootMargin: '200px',
      threshold: 0,
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [handleObserver]);

  const allPosts = data?.pages.flatMap((page) => page.posts) ?? [];

  if (isLoading) {
    return (
      <div className="columns-1 sm:columns-2 gap-4 space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="break-inside-avoid">
            <NuggetCardSkeleton />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Failed to load posts
      </div>
    );
  }

  if (allPosts.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No nuggets in this collection yet
      </div>
    );
  }

  return (
    <>
      <div className="columns-1 sm:columns-2 gap-4 space-y-4">
        {allPosts.map((post) => (
          <div key={post.id} className="break-inside-avoid">
            <NuggetCard post={post} onOpenDetail={setSelectedPost} />
          </div>
        ))}
      </div>

      <div ref={loadMoreRef} className="h-20 flex items-center justify-center">
        {isFetchingNextPage && (
          <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
        )}
        {!hasNextPage && allPosts.length > 0 && (
          <p className="text-sm text-muted-foreground">No more nuggets</p>
        )}
      </div>

      <PostDetailDrawer
        post={selectedPost}
        open={!!selectedPost}
        onOpenChange={(open) => !open && setSelectedPost(null)}
      />
    </>
  );
}
