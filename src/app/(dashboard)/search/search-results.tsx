'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Search as SearchIcon, Loader2, User, Hash } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { NuggetCard } from '@/components/feed';
import { PostDetailDrawer } from '@/components/feed/post-detail-drawer';
import { search, type SearchResults as SearchResultsType } from '@/actions/search';
import { getInitials } from '@/lib/utils';
import type { FeedPost } from '@/lib/types';
import { useDebounce } from '@/hooks/use-debounce';

interface SearchResultsProps {
  initialQuery: string;
}

export function SearchResults({ initialQuery }: SearchResultsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResultsType | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPost, setSelectedPost] = useState<FeedPost | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'posts' | 'users' | 'tags'>('all');

  const debouncedQuery = useDebounce(query, 300);

  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults(null);
      return;
    }

    setIsLoading(true);
    try {
      const data = await search(searchQuery);
      setResults(data);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial search and on query change
  useEffect(() => {
    performSearch(debouncedQuery);

    // Update URL without navigation
    if (debouncedQuery) {
      router.replace(`/search?q=${encodeURIComponent(debouncedQuery)}`, { scroll: false });
    } else {
      router.replace('/search', { scroll: false });
    }
  }, [debouncedQuery, performSearch, router]);

  const hasResults =
    results &&
    (results.posts.length > 0 || results.users.length > 0 || results.tags.length > 0);

  const getFilteredResults = () => {
    if (!results) return null;

    switch (activeTab) {
      case 'posts':
        return { posts: results.posts, users: [], tags: [] };
      case 'users':
        return { posts: [], users: results.users, tags: [] };
      case 'tags':
        return { posts: [], users: [], tags: results.tags };
      default:
        return results;
    }
  };

  const filteredResults = getFilteredResults();

  return (
    <div className="space-y-6">
      {/* Search Input */}
      <div className="relative">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search posts, users, or tags..."
          className="pl-10 h-12 text-lg"
          autoFocus
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* Tabs */}
      {hasResults && (
        <div className="flex gap-2">
          <Badge
            variant={activeTab === 'all' ? 'default' : 'outline'}
            className="cursor-pointer"
            onClick={() => setActiveTab('all')}
          >
            All
          </Badge>
          <Badge
            variant={activeTab === 'posts' ? 'default' : 'outline'}
            className="cursor-pointer"
            onClick={() => setActiveTab('posts')}
          >
            Posts ({results.posts.length})
          </Badge>
          <Badge
            variant={activeTab === 'users' ? 'default' : 'outline'}
            className="cursor-pointer"
            onClick={() => setActiveTab('users')}
          >
            Users ({results.users.length})
          </Badge>
          <Badge
            variant={activeTab === 'tags' ? 'default' : 'outline'}
            className="cursor-pointer"
            onClick={() => setActiveTab('tags')}
          >
            Tags ({results.tags.length})
          </Badge>
        </div>
      )}

      {/* Results */}
      {query && !isLoading && !hasResults && (
        <div className="text-center py-12 text-muted-foreground">
          No results found for "{query}"
        </div>
      )}

      {filteredResults && (
        <div className="space-y-8">
          {/* Users */}
          {filteredResults.users.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                <User className="h-4 w-4" />
                Users
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredResults.users.map((user) => (
                  <Link key={user.id} href={`/profile/${user.username}`}>
                    <Card className="hover:shadow-md hover:border-brand-primary/30 transition-all cursor-pointer">
                      <CardContent className="p-4 flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={user.avatarUrl ?? undefined} alt={user.username} />
                          <AvatarFallback className="bg-brand-primary/10 text-brand-primary">
                            {getInitials(user.fullName || user.username)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {user.fullName || user.username}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            @{user.username} · {user.postsCount} nuggets
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Tags */}
          {filteredResults.tags.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                <Hash className="h-4 w-4" />
                Tags
              </h2>
              <div className="flex flex-wrap gap-2">
                {filteredResults.tags.map((tag) => (
                  <Badge
                    key={tag.id}
                    variant="secondary"
                    className="cursor-pointer text-sm py-1.5 px-3"
                  >
                    {tag.name}
                    <span className="ml-1.5 text-muted-foreground">({tag.postsCount})</span>
                  </Badge>
                ))}
              </div>
            </section>
          )}

          {/* Posts */}
          {filteredResults.posts.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Posts
              </h2>
              <div className="columns-1 sm:columns-2 gap-4 space-y-4">
                {filteredResults.posts.map((post) => (
                  <div key={post.id} className="break-inside-avoid">
                    <NuggetCard post={post} onOpenDetail={setSelectedPost} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Empty state */}
      {!query && (
        <div className="text-center py-12 text-muted-foreground">
          <SearchIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Search for posts, users, or tags</p>
        </div>
      )}

      <PostDetailDrawer
        post={selectedPost}
        open={!!selectedPost}
        onOpenChange={(open) => !open && setSelectedPost(null)}
      />
    </div>
  );
}
