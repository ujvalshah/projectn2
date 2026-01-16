import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  real,
  primaryKey,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================================================
// 1. USERS
// ============================================================================
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey(), // References auth.users
    username: text('username').unique().notNull(),
    email: text('email').notNull(),
    fullName: text('full_name'),
    avatarUrl: text('avatar_url'),
    bio: text('bio'),
    slug: text('slug').unique().notNull(),
    role: text('role').default('user').notNull(), // 'user' | 'admin'
    themePreference: text('theme_preference').default('light'), // 'light' | 'dark' | 'system'
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_users_slug').on(table.slug),
    index('idx_users_email').on(table.email),
    index('idx_users_deleted_at').on(table.deletedAt),
  ]
);

// ============================================================================
// 2. USER_STATS
// ============================================================================
export const userStats = pgTable('user_stats', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  reputationScore: integer('reputation_score').default(0).notNull(),
  followersCount: integer('followers_count').default(0).notNull(),
  followingCount: integer('following_count').default(0).notNull(),
  postsCount: integer('posts_count').default(0).notNull(),
});

// ============================================================================
// 3. POSTS
// ============================================================================
export const posts = pgTable(
  'posts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Content
    title: text('title').notNull(),
    contentText: text('content_text'),
    primaryUrl: text('primary_url'),
    slug: text('slug').unique().notNull(), // Added per decision

    // Media (Array of MediaItem objects)
    mediaMetadata: jsonb('media_metadata').default([]).notNull(),

    // State
    status: text('status').default('published').notNull(), // 'draft' | 'published'
    visibility: text('visibility').default('public').notNull(), // 'public' | 'unlisted' | 'private'

    // Search (populated by trigger)
    searchVector: text('search_vector'), // tsvector stored as text, trigger handles conversion

    // Timestamps
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }), // Added per decision
  },
  (table) => [
    index('idx_posts_user_id').on(table.userId),
    index('idx_posts_created_at').on(table.createdAt),
    index('idx_posts_slug').on(table.slug),
  ]
);

// ============================================================================
// 4. POST_STATS
// ============================================================================
export const postStats = pgTable(
  'post_stats',
  {
    postId: uuid('post_id')
      .primaryKey()
      .references(() => posts.id, { onDelete: 'cascade' }),
    likesCount: integer('likes_count').default(0).notNull(),
    bookmarksCount: integer('bookmarks_count').default(0).notNull(),
    viewsCount: integer('views_count').default(0).notNull(),
    hotScore: real('hot_score').default(0).notNull(),
  },
  (table) => [
    index('idx_post_stats_likes').on(table.likesCount),
    index('idx_post_stats_hot_score').on(table.hotScore),
  ]
);

// ============================================================================
// 5. TAGS
// ============================================================================
export const tags = pgTable(
  'tags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').unique().notNull(),
    slug: text('slug').unique().notNull(),
  },
  (table) => [
    index('idx_tags_slug').on(table.slug),
  ]
);

// ============================================================================
// 6. POST_TAGS
// ============================================================================
export const postTags = pgTable(
  'post_tags',
  {
    postId: uuid('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    tagId: uuid('tag_id')
      .references(() => tags.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.postId, table.tagId] }),
    index('idx_post_tags_post_id').on(table.postId),
    index('idx_post_tags_tag_id').on(table.tagId),
  ]
);

// ============================================================================
// 7. COMMUNITIES
// ============================================================================
export const communities = pgTable(
  'communities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    slug: text('slug').unique().notNull(),
    description: text('description'),
    isModerated: boolean('is_moderated').default(false).notNull(),
  },
  (table) => [
    index('idx_communities_slug').on(table.slug),
    index('idx_communities_is_moderated').on(table.isModerated),
  ]
);

// ============================================================================
// 8. COMMUNITY_POSTS
// ============================================================================
export const communityPosts = pgTable(
  'community_posts',
  {
    postId: uuid('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    communityId: uuid('community_id')
      .references(() => communities.id, { onDelete: 'cascade' })
      .notNull(),
    status: text('status').default('approved').notNull(), // 'pending' | 'approved' | 'rejected'
    moderatedBy: uuid('moderated_by').references(() => users.id),
  },
  (table) => [
    primaryKey({ columns: [table.postId, table.communityId] }),
    index('idx_community_posts_community_id').on(table.communityId),
    index('idx_community_posts_post_id').on(table.postId),
  ]
);

// ============================================================================
// 9. BOOKMARK_FOLDERS
// ============================================================================
export const bookmarkFolders = pgTable(
  'bookmark_folders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').default('Quick Saves').notNull(),
    isDefault: boolean('is_default').default(false).notNull(),
  },
  (table) => [
    index('idx_bookmark_folders_user_id').on(table.userId),
  ]
);

// ============================================================================
// 10. BOOKMARKS
// ============================================================================
export const bookmarks = pgTable(
  'bookmarks',
  {
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    postId: uuid('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    folderId: uuid('folder_id').references(() => bookmarkFolders.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.postId] }),
    index('idx_bookmarks_user_id').on(table.userId),
    index('idx_bookmarks_post_id').on(table.postId),
    index('idx_bookmarks_folder_id').on(table.folderId),
  ]
);

// ============================================================================
// 11. LIKES
// ============================================================================
export const likes = pgTable(
  'likes',
  {
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    postId: uuid('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.postId] }),
    index('idx_likes_post_id').on(table.postId),
    index('idx_likes_user_id').on(table.userId),
  ]
);

// ============================================================================
// 12. COLLECTIONS
// ============================================================================
export const collections = pgTable(
  'collections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    visibility: text('visibility').default('public').notNull(), // 'public' | 'unlisted' | 'private'
  },
  (table) => [
    index('idx_collections_user_id').on(table.userId),
    index('idx_collections_slug').on(table.slug),
    index('idx_collections_visibility').on(table.visibility),
  ]
);

// ============================================================================
// 13. COLLECTION_ITEMS
// ============================================================================
export const collectionItems = pgTable(
  'collection_items',
  {
    collectionId: uuid('collection_id')
      .references(() => collections.id, { onDelete: 'cascade' })
      .notNull(),
    postId: uuid('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.collectionId, table.postId] }),
    index('idx_collection_items_collection_id').on(table.collectionId),
    index('idx_collection_items_sort_order').on(table.collectionId, table.sortOrder),
  ]
);

// ============================================================================
// 14. ANALYTICS_EVENTS
// ============================================================================
export const analyticsEvents = pgTable(
  'analytics_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventName: text('event_name').notNull(),
    userId: uuid('user_id').references(() => users.id),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_analytics_user_id').on(table.userId),
    index('idx_analytics_event_name').on(table.eventName),
  ]
);

// ============================================================================
// RELATIONS
// ============================================================================

export const usersRelations = relations(users, ({ one, many }) => ({
  stats: one(userStats, {
    fields: [users.id],
    references: [userStats.userId],
  }),
  posts: many(posts),
  bookmarkFolders: many(bookmarkFolders),
  bookmarks: many(bookmarks),
  likes: many(likes),
  collections: many(collections),
}));

export const userStatsRelations = relations(userStats, ({ one }) => ({
  user: one(users, {
    fields: [userStats.userId],
    references: [users.id],
  }),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  user: one(users, {
    fields: [posts.userId],
    references: [users.id],
  }),
  stats: one(postStats, {
    fields: [posts.id],
    references: [postStats.postId],
  }),
  postTags: many(postTags),
  communityPosts: many(communityPosts),
  bookmarks: many(bookmarks),
  likes: many(likes),
  collectionItems: many(collectionItems),
}));

export const postStatsRelations = relations(postStats, ({ one }) => ({
  post: one(posts, {
    fields: [postStats.postId],
    references: [posts.id],
  }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  postTags: many(postTags),
}));

export const postTagsRelations = relations(postTags, ({ one }) => ({
  post: one(posts, {
    fields: [postTags.postId],
    references: [posts.id],
  }),
  tag: one(tags, {
    fields: [postTags.tagId],
    references: [tags.id],
  }),
}));

export const communitiesRelations = relations(communities, ({ many }) => ({
  communityPosts: many(communityPosts),
}));

export const communityPostsRelations = relations(communityPosts, ({ one }) => ({
  post: one(posts, {
    fields: [communityPosts.postId],
    references: [posts.id],
  }),
  community: one(communities, {
    fields: [communityPosts.communityId],
    references: [communities.id],
  }),
  moderator: one(users, {
    fields: [communityPosts.moderatedBy],
    references: [users.id],
  }),
}));

export const bookmarkFoldersRelations = relations(bookmarkFolders, ({ one, many }) => ({
  user: one(users, {
    fields: [bookmarkFolders.userId],
    references: [users.id],
  }),
  bookmarks: many(bookmarks),
}));

export const bookmarksRelations = relations(bookmarks, ({ one }) => ({
  user: one(users, {
    fields: [bookmarks.userId],
    references: [users.id],
  }),
  post: one(posts, {
    fields: [bookmarks.postId],
    references: [posts.id],
  }),
  folder: one(bookmarkFolders, {
    fields: [bookmarks.folderId],
    references: [bookmarkFolders.id],
  }),
}));

export const likesRelations = relations(likes, ({ one }) => ({
  user: one(users, {
    fields: [likes.userId],
    references: [users.id],
  }),
  post: one(posts, {
    fields: [likes.postId],
    references: [posts.id],
  }),
}));

export const collectionsRelations = relations(collections, ({ one, many }) => ({
  user: one(users, {
    fields: [collections.userId],
    references: [users.id],
  }),
  items: many(collectionItems),
}));

export const collectionItemsRelations = relations(collectionItems, ({ one }) => ({
  collection: one(collections, {
    fields: [collectionItems.collectionId],
    references: [collections.id],
  }),
  post: one(posts, {
    fields: [collectionItems.postId],
    references: [posts.id],
  }),
}));

// ============================================================================
// TYPE EXPORTS
// ============================================================================
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserStats = typeof userStats.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
export type PostStats = typeof postStats.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type Community = typeof communities.$inferSelect;
export type CommunityPost = typeof communityPosts.$inferSelect;
export type BookmarkFolder = typeof bookmarkFolders.$inferSelect;
export type Bookmark = typeof bookmarks.$inferSelect;
export type Like = typeof likes.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type CollectionItem = typeof collectionItems.$inferSelect;
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
