'use client';

import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Twitter } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TweetEmbedProps {
  tweetId: string;
  fallbackUrl?: string;
  className?: string;
}

declare global {
  interface Window {
    twttr?: {
      widgets: {
        createTweet: (
          tweetId: string,
          container: HTMLElement,
          options?: Record<string, unknown>
        ) => Promise<HTMLElement>;
      };
    };
  }
}

export function TweetEmbed({ tweetId, fallbackUrl, className }: TweetEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadTweet = async () => {
      // Load Twitter widget script if not already loaded
      if (!window.twttr) {
        const script = document.createElement('script');
        script.src = 'https://platform.twitter.com/widgets.js';
        script.async = true;
        document.body.appendChild(script);

        await new Promise<void>((resolve) => {
          script.onload = () => resolve();
          script.onerror = () => {
            if (mounted) setHasError(true);
            resolve();
          };
        });
      }

      if (!containerRef.current || !window.twttr) {
        if (mounted) setHasError(true);
        return;
      }

      try {
        // Clear container
        containerRef.current.innerHTML = '';

        await window.twttr.widgets.createTweet(tweetId, containerRef.current, {
          theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
          dnt: true,
          conversation: 'none',
        });

        if (mounted) setIsLoading(false);
      } catch {
        if (mounted) setHasError(true);
      }
    };

    loadTweet();

    return () => {
      mounted = false;
    };
  }, [tweetId]);

  const tweetUrl = fallbackUrl || `https://twitter.com/i/status/${tweetId}`;

  if (hasError) {
    return (
      <a
        href={tweetUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'flex items-center gap-3 p-4 rounded-lg border bg-muted/50 hover:bg-muted transition-colors',
          className
        )}
      >
        <Twitter className="h-5 w-5 text-[#1DA1F2]" />
        <span className="text-sm font-medium">View on Twitter/X</span>
        <ExternalLink className="h-4 w-4 ml-auto text-muted-foreground" />
      </a>
    );
  }

  return (
    <div className={cn('min-h-[200px]', className)}>
      {isLoading && (
        <div className="flex items-center justify-center h-[200px] bg-muted/50 rounded-lg animate-pulse">
          <Twitter className="h-8 w-8 text-muted-foreground" />
        </div>
      )}
      <div ref={containerRef} className={isLoading ? 'hidden' : ''} />
    </div>
  );
}
