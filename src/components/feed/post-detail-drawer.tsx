'use client';

import { Heart, Bookmark, ExternalLink, Share2 } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { YouTubeEmbed, TweetEmbed, LinkPreview, ImageGallery } from '@/components/media';
import { cn, formatRelativeTime, getInitials, getHostname } from '@/lib/utils';
import { useToggleLike, useToggleBookmark } from '@/hooks/use-interactions';
import type { FeedPost, MediaMetadata, ImageMediaItem } from '@/lib/types';

interface PostDetailDrawerProps {
  post: FeedPost | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PostDetailDrawer({ post, open, onOpenChange }: PostDetailDrawerProps) {
  const toggleLike = useToggleLike();
  const toggleBookmark = useToggleBookmark();

  if (!post) return null;

  const displayName = post.user.fullName || post.user.username;

  const handleLikeClick = () => {
    toggleLike.mutate({
      postId: post.id,
      currentlyLiked: post.isLiked ?? false,
    });
  };

  const handleBookmarkClick = () => {
    toggleBookmark.mutate({
      postId: post.id,
      currentlyBookmarked: post.isBookmarked ?? false,
    });
  };

  const handleShare = async () => {
    const shareUrl = window.location.origin + '/post/' + post.slug;

    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title || 'Check out this nugget',
          text: post.contentText || '',
          url: shareUrl,
        });
      } catch {
        // User cancelled or share failed, fallback to clipboard
        await navigator.clipboard.writeText(shareUrl);
      }
    } else {
      await navigator.clipboard.writeText(shareUrl);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[90vh] sm:h-[85vh] rounded-t-xl p-0"
      >
        <ScrollArea className="h-full">
          {/* Media Gallery */}
          {post.mediaMetadata && post.mediaMetadata.length > 0 && (
            <MediaGallerySection media={post.mediaMetadata} />
          )}

          <div className="p-6">
            {/* Header */}
            <SheetHeader className="mb-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={post.user.avatarUrl ?? undefined} alt={displayName} />
                    <AvatarFallback className="bg-brand-primary/10 text-brand-primary">
                      {getInitials(displayName)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold">{displayName}</p>
                    <p className="text-sm text-muted-foreground">
                      @{post.user.username} · {formatRelativeTime(post.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            </SheetHeader>

            {/* Title */}
            {post.title && (
              <SheetTitle className="text-xl font-bold mb-4">
                {post.title}
              </SheetTitle>
            )}

            {/* Body */}
            {post.contentText && (
              <div className="prose prose-sm dark:prose-invert max-w-none mb-6">
                <p className="whitespace-pre-wrap">{post.contentText}</p>
              </div>
            )}

            {/* Source URL */}
            {post.primaryUrl && getHostname(post.primaryUrl) && (
              <a
                href={post.primaryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-3 mb-6 rounded-lg border bg-muted/50 hover:bg-muted transition-colors"
              >
                <ExternalLink className="h-4 w-4 text-brand-primary flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-brand-primary truncate">
                    {getHostname(post.primaryUrl) ?? 'Link'}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {post.primaryUrl}
                  </p>
                </div>
              </a>
            )}

            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {post.tags.map((tag) => (
                  <Badge key={tag.id} variant="secondary">
                    {tag.name}
                  </Badge>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-between py-4 border-t border-b">
              <div className="flex items-center gap-6">
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    'gap-2',
                    post.isLiked && 'text-red-500'
                  )}
                  onClick={handleLikeClick}
                  disabled={toggleLike.isPending}
                >
                  <Heart className={cn('h-5 w-5', post.isLiked && 'fill-current')} />
                  <span>{post.stats.likesCount}</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    'gap-2',
                    post.isBookmarked && 'text-brand-primary'
                  )}
                  onClick={handleBookmarkClick}
                  disabled={toggleBookmark.isPending}
                >
                  <Bookmark className={cn('h-5 w-5', post.isBookmarked && 'fill-current')} />
                  <span>{post.stats.bookmarksCount}</span>
                </Button>
              </div>
              <Button variant="ghost" size="sm" onClick={handleShare}>
                <Share2 className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

interface MediaGallerySectionProps {
  media: MediaMetadata;
}

function MediaGallerySection({ media }: MediaGallerySectionProps) {
  // Group media by type
  const youtubeMedia = media.filter((m) => m.type === 'youtube');
  const imageMedia = media.filter((m) => m.type === 'image') as ImageMediaItem[];
  const tweetMedia = media.filter((m) => m.type === 'tweet');
  const linkMedia = media.filter((m) => m.type === 'link');

  return (
    <div className="space-y-4">
      {/* YouTube videos */}
      {youtubeMedia.map((item, index) => {
        if (item.type !== 'youtube') return null;
        return (
          <YouTubeEmbed
            key={`youtube-${index}`}
            videoId={item.videoId}
            title={item.title}
            thumbnailUrl={item.thumbnailUrl}
          />
        );
      })}

      {/* Images */}
      {imageMedia.length > 0 && (
        <ImageGallery images={imageMedia} />
      )}

      {/* Tweets */}
      {tweetMedia.map((item, index) => {
        if (item.type !== 'tweet') return null;
        return (
          <div key={`tweet-${index}`} className="px-4">
            <TweetEmbed
              tweetId={item.id}
              fallbackUrl={item.fallbackUrl}
            />
          </div>
        );
      })}

      {/* Link previews */}
      {linkMedia.map((item, index) => {
        if (item.type !== 'link') return null;
        return (
          <div key={`link-${index}`} className="px-4">
            <LinkPreview
              url={item.url}
              title={item.title}
              description={item.description}
              imageUrl={item.imageUrl}
              siteName={item.siteName}
            />
          </div>
        );
      })}
    </div>
  );
}
