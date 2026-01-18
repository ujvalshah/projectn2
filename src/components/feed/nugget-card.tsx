'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Heart, Bookmark, ExternalLink, Play, FolderPlus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn, formatRelativeTime, getInitials, getHostname } from '@/lib/utils';
import { useToggleLike, useToggleBookmark } from '@/hooks/use-interactions';
import { AddToCollectionDialog } from '@/components/collection';
import type { FeedPost, MediaItem } from '@/lib/types';

interface NuggetCardProps {
  post: FeedPost;
  onOpenDetail?: (post: FeedPost) => void;
}

export function NuggetCard({ post, onOpenDetail }: NuggetCardProps) {
  const [imageError, setImageError] = useState(false);
  const firstMedia = post.mediaMetadata?.[0];
  const hasMedia = firstMedia && !imageError;
  const displayName = post.user.fullName || post.user.username;

  const toggleLike = useToggleLike();
  const toggleBookmark = useToggleBookmark();

  const handleCardClick = () => {
    onOpenDetail?.(post);
  };

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleLike.mutate({
      postId: post.id,
      currentlyLiked: post.isLiked ?? false,
    });
  };

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleBookmark.mutate({
      postId: post.id,
      currentlyBookmarked: post.isBookmarked ?? false,
    });
  };

  return (
    <Card
      className="overflow-hidden cursor-pointer transition-all hover:shadow-md hover:border-brand-primary/30"
      onClick={handleCardClick}
    >
      {/* Media Section */}
      {hasMedia && (
        <MediaPreview media={firstMedia} onError={() => setImageError(true)} />
      )}

      <CardContent className="p-4">
        {/* Header: User info */}
        <div className="flex items-center gap-2 mb-2">
          <Avatar className="h-6 w-6">
            <AvatarImage src={post.user.avatarUrl ?? undefined} alt={displayName} />
            <AvatarFallback className="text-xs bg-brand-primary/10 text-brand-primary">
              {getInitials(displayName)}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium truncate">{displayName}</span>
          <span className="text-xs text-muted-foreground">
            {formatRelativeTime(post.createdAt)}
          </span>
        </div>

        {/* Title */}
        {post.title && (
          <h3 className="font-semibold text-base leading-tight mb-2 line-clamp-2">
            {post.title}
          </h3>
        )}

        {/* Body preview */}
        {post.contentText && (
          <p className="text-sm text-muted-foreground line-clamp-3 mb-3">
            {post.contentText}
          </p>
        )}

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {post.tags.slice(0, 3).map((tag) => (
              <Badge
                key={tag.id}
                variant="secondary"
                className="text-xs px-2 py-0"
              >
                {tag.name}
              </Badge>
            ))}
            {post.tags.length > 3 && (
              <Badge variant="outline" className="text-xs px-2 py-0">
                +{post.tags.length - 3}
              </Badge>
            )}
          </div>
        )}

        {/* Source URL */}
        {post.primaryUrl && getHostname(post.primaryUrl) && (
          <a
            href={post.primaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1 text-xs text-brand-primary hover:underline mb-3 truncate"
          >
            <ExternalLink className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">{getHostname(post.primaryUrl) ?? 'Link'}</span>
          </a>
        )}

        {/* Stats */}
        <div className="flex items-center gap-4 pt-2 border-t">
          <button
            onClick={handleLikeClick}
            disabled={toggleLike.isPending}
            className={cn(
              'flex items-center gap-1 transition-colors',
              post.isLiked
                ? 'text-red-500'
                : 'text-muted-foreground hover:text-red-500'
            )}
          >
            <Heart
              className={cn('h-4 w-4', post.isLiked && 'fill-current')}
            />
            <span className="text-xs">{post.stats.likesCount}</span>
          </button>
          <button
            onClick={handleBookmarkClick}
            disabled={toggleBookmark.isPending}
            className={cn(
              'flex items-center gap-1 transition-colors',
              post.isBookmarked
                ? 'text-brand-primary'
                : 'text-muted-foreground hover:text-brand-primary'
            )}
          >
            <Bookmark
              className={cn('h-4 w-4', post.isBookmarked && 'fill-current')}
            />
            <span className="text-xs">{post.stats.bookmarksCount}</span>
          </button>
          <div onClick={(e) => e.stopPropagation()}>
            <AddToCollectionDialog
              postId={post.id}
              trigger={
                <button className="flex items-center gap-1 text-muted-foreground hover:text-brand-primary transition-colors">
                  <FolderPlus className="h-4 w-4" />
                </button>
              }
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface MediaPreviewProps {
  media: MediaItem;
  onError: () => void;
}

function MediaPreview({ media, onError }: MediaPreviewProps) {
  const aspectRatio = getAspectRatio(media);

  if (media.type === 'youtube') {
    return (
      <div className={cn('relative bg-muted', aspectRatio)}>
        <Image
          src={media.thumbnailUrl}
          alt={media.title || 'Video thumbnail'}
          fill
          className="object-cover"
          onError={onError}
        />
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <div className="rounded-full bg-white/90 p-3">
            <Play className="h-6 w-6 text-black fill-black" />
          </div>
        </div>
      </div>
    );
  }

  if (media.type === 'image' && media.url) {
    return (
      <div className={cn('relative bg-muted', aspectRatio)}>
        <Image
          src={media.url}
          alt={media.alt || 'Post image'}
          fill
          className="object-cover"
          onError={onError}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>
    );
  }

  if (media.type === 'link' && media.imageUrl) {
    return (
      <div className={cn('relative bg-muted', aspectRatio)}>
        <Image
          src={media.imageUrl}
          alt="Link preview"
          fill
          className="object-cover"
          onError={onError}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>
    );
  }

  return null;
}

function getAspectRatio(media: MediaItem): string {
  // Default to 16:9 for videos and youtube
  if (media.type === 'youtube') {
    return 'aspect-video';
  }

  // Use provided dimensions if available for images
  if (media.type === 'image' && media.width && media.height) {
    const ratio = media.width / media.height;
    if (ratio > 1.5) return 'aspect-video'; // Wide
    if (ratio < 0.75) return 'aspect-[3/4]'; // Tall
    return 'aspect-square'; // Square-ish
  }

  // Default to 4:3 for images
  if (media.type === 'image') {
    return 'aspect-[4/3]';
  }

  // Default to 16:9 for link previews
  return 'aspect-video';
}

// Skeleton component for loading state
export function NuggetCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="aspect-video bg-muted animate-pulse" />
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-full bg-muted animate-pulse" />
          <div className="h-4 w-24 bg-muted rounded animate-pulse" />
        </div>
        <div className="h-5 w-full bg-muted rounded animate-pulse" />
        <div className="h-4 w-3/4 bg-muted rounded animate-pulse" />
        <div className="flex gap-2 pt-2 border-t">
          <div className="h-4 w-12 bg-muted rounded animate-pulse" />
          <div className="h-4 w-12 bg-muted rounded animate-pulse" />
        </div>
      </CardContent>
    </Card>
  );
}
