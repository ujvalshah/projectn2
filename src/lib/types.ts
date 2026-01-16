// ============================================================================
// MEDIA TYPES (for posts.media_metadata JSONB)
// ============================================================================

export type ImageMediaItem = {
  type: 'image';
  url: string;
  width: number;
  height: number;
  blurhash: string;
  alt?: string;
};

export type YouTubeMediaItem = {
  type: 'youtube';
  videoId: string;
  title: string;
  thumbnailUrl: string;
};

export type TweetMediaItem = {
  type: 'tweet';
  id: string;
  fallbackUrl?: string;
};

export type LinkMediaItem = {
  type: 'link';
  url: string;
  title: string;
  description?: string;
  imageUrl?: string;
  siteName?: string;
};

export type MediaItem = ImageMediaItem | YouTubeMediaItem | TweetMediaItem | LinkMediaItem;

export type MediaMetadata = MediaItem[];

// ============================================================================
// FEED TYPES
// ============================================================================

export type FeedSort = 'recent' | 'trending';

export type FeedFilters = {
  communityId?: string;
  tagId?: string;
  userId?: string;
  sort: FeedSort;
};

// Post with all related data for feed display
export type FeedPost = {
  id: string;
  title: string;
  contentText: string | null;
  primaryUrl: string | null;
  slug: string;
  mediaMetadata: MediaMetadata;
  status: string;
  visibility: string;
  createdAt: Date;
  user: {
    id: string;
    username: string;
    fullName: string | null;
    avatarUrl: string | null;
    slug: string;
  };
  stats: {
    likesCount: number;
    bookmarksCount: number;
    viewsCount: number;
    hotScore: number;
  };
  tags: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  // User-specific state (null if not authenticated)
  isLiked?: boolean;
  isBookmarked?: boolean;
};

export type FeedResponse = {
  posts: FeedPost[];
  nextCursor: string | null;
  hasMore: boolean;
};

// ============================================================================
// USER TYPES
// ============================================================================

export type UserProfile = {
  id: string;
  username: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  slug: string;
  role: string;
  themePreference: string;
  createdAt: Date;
  stats: {
    reputationScore: number;
    followersCount: number;
    followingCount: number;
    postsCount: number;
  };
};

// ============================================================================
// COMMUNITY TYPES
// ============================================================================

export type CommunityWithStats = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isModerated: boolean;
  postsCount: number;
};

// ============================================================================
// COLLECTION TYPES
// ============================================================================

export type CollectionWithItems = {
  id: string;
  title: string;
  slug: string;
  visibility: string;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
  itemCount: number;
  previewImages: string[];
};

// ============================================================================
// PAGINATION TYPES
// ============================================================================

export type PaginationParams = {
  cursor?: string;
  limit?: number;
};

export type PaginatedResponse<T> = {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
};
