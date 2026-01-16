'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ExternalLink, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LinkPreviewProps {
  url: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  siteName?: string;
  className?: string;
  variant?: 'card' | 'compact';
}

export function LinkPreview({
  url,
  title,
  description,
  imageUrl,
  siteName,
  className,
  variant = 'card',
}: LinkPreviewProps) {
  const [imageError, setImageError] = useState(false);

  let hostname = '';
  try {
    hostname = new URL(url).hostname.replace('www.', '');
  } catch {
    hostname = url;
  }

  const displaySiteName = siteName || hostname;

  if (variant === 'compact') {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'flex items-center gap-2 p-2 rounded-md border bg-muted/30 hover:bg-muted/50 transition-colors text-sm',
          className
        )}
      >
        <Globe className="h-4 w-4 text-muted-foreground flex-shrink-0" />
        <span className="truncate text-foreground">{title || hostname}</span>
        <ExternalLink className="h-3 w-3 text-muted-foreground flex-shrink-0 ml-auto" />
      </a>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'block overflow-hidden rounded-lg border bg-card hover:bg-muted/50 transition-colors',
        className
      )}
    >
      {/* Image */}
      {imageUrl && !imageError && (
        <div className="relative aspect-[2/1] bg-muted">
          <Image
            src={imageUrl}
            alt={title || 'Link preview'}
            fill
            className="object-cover"
            onError={() => setImageError(true)}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        {/* Site name / favicon */}
        <div className="flex items-center gap-2 mb-2">
          <Globe className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs text-muted-foreground uppercase tracking-wide">
            {displaySiteName}
          </span>
        </div>

        {/* Title */}
        {title && (
          <h4 className="font-semibold text-sm leading-snug line-clamp-2 mb-1">
            {title}
          </h4>
        )}

        {/* Description */}
        {description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {description}
          </p>
        )}
      </div>
    </a>
  );
}
