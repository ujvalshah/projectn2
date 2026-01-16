'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Play } from 'lucide-react';
import { cn } from '@/lib/utils';

interface YouTubeEmbedProps {
  videoId: string;
  title?: string;
  thumbnailUrl?: string;
  className?: string;
  autoplay?: boolean;
}

export function YouTubeEmbed({
  videoId,
  title,
  thumbnailUrl,
  className,
  autoplay = false,
}: YouTubeEmbedProps) {
  const [isPlaying, setIsPlaying] = useState(autoplay);

  const thumbnail = thumbnailUrl || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;

  if (isPlaying) {
    return (
      <div className={cn('aspect-video w-full bg-black', className)}>
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title || 'YouTube video'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="w-full h-full"
        />
      </div>
    );
  }

  return (
    <button
      onClick={() => setIsPlaying(true)}
      className={cn(
        'relative aspect-video w-full bg-muted overflow-hidden group',
        className
      )}
      aria-label={`Play ${title || 'video'}`}
    >
      <Image
        src={thumbnail}
        alt={title || 'Video thumbnail'}
        fill
        className="object-cover transition-transform group-hover:scale-105"
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
      />
      <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition-colors group-hover:bg-black/40">
        <div className="rounded-full bg-red-600 p-4 shadow-lg transition-transform group-hover:scale-110">
          <Play className="h-8 w-8 text-white fill-white" />
        </div>
      </div>
      {title && (
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
          <p className="text-white text-sm font-medium line-clamp-2">{title}</p>
        </div>
      )}
    </button>
  );
}
