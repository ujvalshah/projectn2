'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X, Link as LinkIcon, Image as ImageIcon, Youtube, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { createPost, getTags, getCommunities } from '@/actions/posts';
import { extractYouTubeId } from '@/lib/utils';
import { toast } from 'sonner';
import type { Tag, Community } from '@/db/schema';
import type { MediaMetadata, YouTubeMediaItem, LinkMediaItem } from '@/lib/types';

interface CreatePostDialogProps {
  trigger?: React.ReactNode;
}

export function CreatePostDialog({ trigger }: CreatePostDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [contentText, setContentText] = useState('');
  const [primaryUrl, setPrimaryUrl] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [selectedCommunityIds, setSelectedCommunityIds] = useState<string[]>([]);
  const [mediaMetadata, setMediaMetadata] = useState<MediaMetadata>([]);

  // Options
  const [tags, setTags] = useState<Tag[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);

  // Load tags and communities when dialog opens
  useEffect(() => {
    if (open && tags.length === 0) {
      loadOptions();
    }
  }, [open]);

  const loadOptions = async () => {
    setLoadingOptions(true);
    try {
      const [tagsData, communitiesData] = await Promise.all([getTags(), getCommunities()]);
      setTags(tagsData);
      setCommunities(communitiesData);
    } catch (error) {
      console.error('Failed to load options:', error);
    } finally {
      setLoadingOptions(false);
    }
  };

  // Auto-detect YouTube videos from URL
  useEffect(() => {
    if (!primaryUrl) return;

    const youtubeId = extractYouTubeId(primaryUrl);
    if (youtubeId) {
      // Check if we already have this video
      const hasYoutube = mediaMetadata.some(
        (m) => m.type === 'youtube' && m.videoId === youtubeId
      );

      if (!hasYoutube) {
        const youtubeMedia: YouTubeMediaItem = {
          type: 'youtube',
          videoId: youtubeId,
          title: title || 'YouTube Video',
          thumbnailUrl: `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`,
        };
        setMediaMetadata([youtubeMedia]);
      }
    }
  }, [primaryUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }

    setIsLoading(true);

    try {
      const result = await createPost({
        title: title.trim(),
        contentText: contentText.trim() || undefined,
        primaryUrl: primaryUrl.trim() || undefined,
        mediaMetadata,
        tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
        communityIds: selectedCommunityIds.length > 0 ? selectedCommunityIds : undefined,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success('Nugget created!');
      setOpen(false);
      resetForm();
      router.refresh();
    } catch (error) {
      toast.error('Failed to create post');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setContentText('');
    setPrimaryUrl('');
    setSelectedTagIds([]);
    setSelectedCommunityIds([]);
    setMediaMetadata([]);
  };

  const toggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const toggleCommunity = (communityId: string) => {
    setSelectedCommunityIds((prev) =>
      prev.includes(communityId)
        ? prev.filter((id) => id !== communityId)
        : [...prev, communityId]
    );
  };

  const removeMedia = (index: number) => {
    setMediaMetadata((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Create Nugget
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Create a Nugget</DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-6 px-6">
          <form onSubmit={handleSubmit} className="space-y-4 pb-4">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What's the key insight?"
                maxLength={200}
                disabled={isLoading}
              />
            </div>

            {/* Content */}
            <div className="space-y-2">
              <Label htmlFor="content">Details</Label>
              <Textarea
                id="content"
                value={contentText}
                onChange={(e) => setContentText(e.target.value)}
                placeholder="Add more context or your thoughts..."
                rows={4}
                maxLength={5000}
                disabled={isLoading}
              />
            </div>

            {/* URL */}
            <div className="space-y-2">
              <Label htmlFor="url">Source URL</Label>
              <div className="relative">
                <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="url"
                  value={primaryUrl}
                  onChange={(e) => setPrimaryUrl(e.target.value)}
                  placeholder="https://..."
                  className="pl-10"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Media Preview */}
            {mediaMetadata.length > 0 && (
              <div className="space-y-2">
                <Label>Media</Label>
                <div className="flex flex-wrap gap-2">
                  {mediaMetadata.map((media, index) => (
                    <div
                      key={index}
                      className="relative group rounded-md overflow-hidden bg-muted"
                    >
                      {media.type === 'youtube' && (
                        <div className="flex items-center gap-2 p-2 pr-8">
                          <Youtube className="h-4 w-4 text-red-500" />
                          <span className="text-sm truncate max-w-[150px]">
                            {media.title}
                          </span>
                        </div>
                      )}
                      {media.type === 'link' && (
                        <div className="flex items-center gap-2 p-2 pr-8">
                          <LinkIcon className="h-4 w-4 text-brand-primary" />
                          <span className="text-sm truncate max-w-[150px]">
                            {media.title}
                          </span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeMedia(index)}
                        className="absolute top-1 right-1 p-1 rounded-full bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            <div className="space-y-2">
              <Label>Tags</Label>
              {loadingOptions ? (
                <div className="text-sm text-muted-foreground">Loading...</div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Badge
                      key={tag.id}
                      variant={selectedTagIds.includes(tag.id) ? 'default' : 'outline'}
                      className="cursor-pointer"
                      onClick={() => toggleTag(tag.id)}
                    >
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Communities */}
            {communities.length > 0 && (
              <div className="space-y-2">
                <Label>Communities</Label>
                <div className="flex flex-wrap gap-2">
                  {communities.map((community) => (
                    <Badge
                      key={community.id}
                      variant={selectedCommunityIds.includes(community.id) ? 'default' : 'outline'}
                      className="cursor-pointer"
                      onClick={() => toggleCommunity(community.id)}
                    >
                      {community.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Submit */}
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading || !title.trim()}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Nugget'
                )}
              </Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
