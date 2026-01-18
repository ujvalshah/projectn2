-- ============================================================================
-- NUGGETS - RLS Policies, Triggers, and Functions
-- Run this in Supabase SQL Editor AFTER schema is created
-- ============================================================================

-- ============================================================================
-- 1. ENABLE RLS ON ALL TABLES
-- ============================================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmark_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 2. USERS TABLE POLICIES
-- ============================================================================

-- Anyone can view public user profiles
CREATE POLICY "Users are viewable by everyone"
  ON users FOR SELECT
  USING (deleted_at IS NULL);

-- Users can update their own profile
CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Users can insert their own record (via trigger on auth.users)
CREATE POLICY "Users can insert their own record"
  ON users FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ============================================================================
-- 3. USER_STATS TABLE POLICIES
-- ============================================================================

-- Anyone can view user stats
CREATE POLICY "User stats are viewable by everyone"
  ON user_stats FOR SELECT
  USING (true);

-- System updates stats via service role (no direct user updates)
CREATE POLICY "System can manage user stats"
  ON user_stats FOR ALL
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- 4. POSTS TABLE POLICIES
-- ============================================================================

-- Public posts visible to all, private posts only to owner
CREATE POLICY "Posts visibility control"
  ON posts FOR SELECT
  USING (
    deleted_at IS NULL AND (
      visibility = 'public'
      OR visibility = 'unlisted'
      OR (visibility = 'private' AND auth.uid() = user_id)
    )
  );

-- Users can only insert their own posts
CREATE POLICY "Users can insert their own posts"
  ON posts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can only update their own posts
CREATE POLICY "Users can update their own posts"
  ON posts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can only delete their own posts (soft delete via update)
CREATE POLICY "Users can delete their own posts"
  ON posts FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 5. POST_STATS TABLE POLICIES
-- ============================================================================

-- Anyone can view post stats
CREATE POLICY "Post stats are viewable by everyone"
  ON post_stats FOR SELECT
  USING (true);

-- System manages post stats
CREATE POLICY "System can manage post stats"
  ON post_stats FOR ALL
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- 6. TAGS TABLE POLICIES
-- ============================================================================

-- Tags are public (anyone can view)
CREATE POLICY "Tags are viewable by everyone"
  ON tags FOR SELECT
  USING (true);

-- Authenticated users can create tags
CREATE POLICY "Authenticated users can create tags"
  ON tags FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================================================
-- 7. POST_TAGS TABLE POLICIES
-- ============================================================================

-- Anyone can view post tags
CREATE POLICY "Post tags are viewable by everyone"
  ON post_tags FOR SELECT
  USING (true);

-- Users can tag their own posts
CREATE POLICY "Users can tag their own posts"
  ON post_tags FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM posts
      WHERE posts.id = post_tags.post_id
      AND posts.user_id = auth.uid()
    )
  );

-- Users can remove tags from their own posts
CREATE POLICY "Users can untag their own posts"
  ON post_tags FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM posts
      WHERE posts.id = post_tags.post_id
      AND posts.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 8. COMMUNITIES TABLE POLICIES
-- ============================================================================

-- Communities are public (anyone can view)
CREATE POLICY "Communities are viewable by everyone"
  ON communities FOR SELECT
  USING (true);

-- Only admins can create communities (for MVP)
CREATE POLICY "Only admins can create communities"
  ON communities FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- ============================================================================
-- 9. COMMUNITY_POSTS TABLE POLICIES
-- ============================================================================

-- Anyone can view approved community posts, owners can see their pending posts
CREATE POLICY "Community posts visibility"
  ON community_posts FOR SELECT
  USING (
    status = 'approved'
    OR EXISTS (
      SELECT 1 FROM posts
      WHERE posts.id = community_posts.post_id
      AND posts.user_id = auth.uid()
    )
  );

-- Users can submit their posts to communities
CREATE POLICY "Users can submit posts to communities"
  ON community_posts FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM posts
      WHERE posts.id = community_posts.post_id
      AND posts.user_id = auth.uid()
    )
  );

-- Admins can moderate community posts
CREATE POLICY "Admins can moderate community posts"
  ON community_posts FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- ============================================================================
-- 10. BOOKMARK_FOLDERS TABLE POLICIES
-- ============================================================================

-- Users can only view their own bookmark folders
CREATE POLICY "Users can view their own folders"
  ON bookmark_folders FOR SELECT
  USING (auth.uid() = user_id);

-- Users can create their own folders
CREATE POLICY "Users can create their own folders"
  ON bookmark_folders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own folders
CREATE POLICY "Users can update their own folders"
  ON bookmark_folders FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own folders
CREATE POLICY "Users can delete their own folders"
  ON bookmark_folders FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 11. BOOKMARKS TABLE POLICIES
-- ============================================================================

-- Users can only view their own bookmarks
CREATE POLICY "Users can view their own bookmarks"
  ON bookmarks FOR SELECT
  USING (auth.uid() = user_id);

-- Users can create their own bookmarks
CREATE POLICY "Users can bookmark posts"
  ON bookmarks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own bookmarks (change folder)
CREATE POLICY "Users can update their own bookmarks"
  ON bookmarks FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own bookmarks
CREATE POLICY "Users can unbookmark posts"
  ON bookmarks FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 12. LIKES TABLE POLICIES
-- ============================================================================

-- Anyone can view likes (for counts)
CREATE POLICY "Likes are viewable by everyone"
  ON likes FOR SELECT
  USING (true);

-- Users can like posts
CREATE POLICY "Users can like posts"
  ON likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can unlike posts
CREATE POLICY "Users can unlike posts"
  ON likes FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 13. COLLECTIONS TABLE POLICIES
-- ============================================================================

-- Public collections visible to all, private only to owner
CREATE POLICY "Collections visibility control"
  ON collections FOR SELECT
  USING (
    visibility = 'public'
    OR auth.uid() = user_id
  );

-- Users can create their own collections
CREATE POLICY "Users can create collections"
  ON collections FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own collections
CREATE POLICY "Users can update their own collections"
  ON collections FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own collections
CREATE POLICY "Users can delete their own collections"
  ON collections FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 14. COLLECTION_ITEMS TABLE POLICIES
-- ============================================================================

-- Anyone can view collection items (if collection is public)
CREATE POLICY "Collection items visibility"
  ON collection_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM collections
      WHERE collections.id = collection_items.collection_id
      AND (collections.visibility = 'public' OR collections.user_id = auth.uid())
    )
  );

-- Collection owners can add items
CREATE POLICY "Collection owners can add items"
  ON collection_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM collections
      WHERE collections.id = collection_items.collection_id
      AND collections.user_id = auth.uid()
    )
  );

-- Collection owners can reorder items
CREATE POLICY "Collection owners can update items"
  ON collection_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM collections
      WHERE collections.id = collection_items.collection_id
      AND collections.user_id = auth.uid()
    )
  );

-- Collection owners can remove items
CREATE POLICY "Collection owners can remove items"
  ON collection_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM collections
      WHERE collections.id = collection_items.collection_id
      AND collections.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 15. ANALYTICS_EVENTS TABLE POLICIES
-- ============================================================================

-- Anyone can insert analytics events
CREATE POLICY "Anyone can insert analytics events"
  ON analytics_events FOR INSERT
  WITH CHECK (true);

-- Only admins can view analytics
CREATE POLICY "Only admins can view analytics"
  ON analytics_events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- ============================================================================
-- TRIGGERS AND FUNCTIONS
-- ============================================================================

-- ============================================================================
-- User Creation Trigger (creates users + user_stats when auth.users is created)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, username, slug, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(
      NEW.raw_user_meta_data->>'username',
      split_part(NEW.email, '@', 1) || '-' || substr(NEW.id::text, 1, 4)
    ),
    'user'
  );

  INSERT INTO public.user_stats (user_id)
  VALUES (NEW.id);

  -- Create default bookmark folder
  INSERT INTO public.bookmark_folders (user_id, name, is_default)
  VALUES (NEW.id, 'Quick Saves', true);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- Post Stats Trigger (creates post_stats when post is created)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_post()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.post_stats (post_id)
  VALUES (NEW.id);

  -- Increment user's posts count
  UPDATE public.user_stats
  SET posts_count = posts_count + 1
  WHERE user_id = NEW.user_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_post_created ON posts;
CREATE TRIGGER on_post_created
  AFTER INSERT ON posts
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_post();

-- ============================================================================
-- Like Count Triggers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_like_insert()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.post_stats
  SET likes_count = likes_count + 1
  WHERE post_id = NEW.post_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.handle_like_delete()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.post_stats
  SET likes_count = GREATEST(likes_count - 1, 0)
  WHERE post_id = OLD.post_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_like_insert ON likes;
CREATE TRIGGER on_like_insert
  AFTER INSERT ON likes
  FOR EACH ROW EXECUTE FUNCTION public.handle_like_insert();

DROP TRIGGER IF EXISTS on_like_delete ON likes;
CREATE TRIGGER on_like_delete
  AFTER DELETE ON likes
  FOR EACH ROW EXECUTE FUNCTION public.handle_like_delete();

-- ============================================================================
-- Bookmark Count Triggers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_bookmark_insert()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.post_stats
  SET bookmarks_count = bookmarks_count + 1
  WHERE post_id = NEW.post_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.handle_bookmark_delete()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.post_stats
  SET bookmarks_count = GREATEST(bookmarks_count - 1, 0)
  WHERE post_id = OLD.post_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_bookmark_insert ON bookmarks;
CREATE TRIGGER on_bookmark_insert
  AFTER INSERT ON bookmarks
  FOR EACH ROW EXECUTE FUNCTION public.handle_bookmark_insert();

DROP TRIGGER IF EXISTS on_bookmark_delete ON bookmarks;
CREATE TRIGGER on_bookmark_delete
  AFTER DELETE ON bookmarks
  FOR EACH ROW EXECUTE FUNCTION public.handle_bookmark_delete();

-- ============================================================================
-- Hot Score Update Function (run via cron every 5 minutes)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_hot_scores()
RETURNS void AS $$
BEGIN
  UPDATE post_stats ps
  SET hot_score = (ps.likes_count + 1) /
    POWER(EXTRACT(EPOCH FROM (now() - p.created_at))/3600 + 2, 1.8)
  FROM posts p
  WHERE p.id = ps.post_id
    AND p.created_at > now() - interval '7 days'
    AND p.deleted_at IS NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Full-Text Search Setup
-- ============================================================================

-- Enable pg_trgm extension for fuzzy search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Create trigram indexes for fuzzy search
CREATE INDEX IF NOT EXISTS idx_users_username_trgm ON users USING gin(username gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tags_name_trgm ON tags USING gin(name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_posts_title_trgm ON posts USING gin(title gin_trgm_ops);

-- Create GIN index for full-text search on posts
-- Note: schema.ts defines search_vector as text, but we need tsvector for full-text search
-- Convert the text column to tsvector type if it exists as text
DO $$ 
BEGIN
  -- If search_vector exists as text, drop it and recreate as tsvector
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'posts' 
    AND column_name = 'search_vector' 
    AND data_type = 'text'
  ) THEN
    ALTER TABLE posts DROP COLUMN IF EXISTS search_vector;
  END IF;
  
  -- Create as tsvector type (required for full-text search)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'posts' 
    AND column_name = 'search_vector' 
    AND udt_name = 'tsvector'
  ) THEN
    ALTER TABLE posts ADD COLUMN search_vector tsvector;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION posts_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.content_text, '')), 'B');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS posts_search_vector_trigger ON posts;
CREATE TRIGGER posts_search_vector_trigger
  BEFORE INSERT OR UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION posts_search_vector_update();

CREATE INDEX IF NOT EXISTS idx_posts_search_vector ON posts USING gin(search_vector);

-- ============================================================================
-- Storage Bucket Setup (run this separately if needed)
-- ============================================================================

-- Create storage bucket for post media
-- Note: This may need to be done via Supabase Dashboard or API
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('posts-media', 'posts-media', true)
-- ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- Additional Indexes (per spec Section 3.G)
-- ============================================================================

-- Posts table indexes (missing from schema.ts)
CREATE INDEX IF NOT EXISTS idx_posts_visibility ON posts(visibility) WHERE visibility = 'public';
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status) WHERE status = 'published';

-- User stats indexes
CREATE INDEX IF NOT EXISTS idx_user_stats_reputation ON user_stats(reputation_score DESC);

-- Post tags indexes (already in schema, but ensure they exist)
CREATE INDEX IF NOT EXISTS idx_post_tags_post_id ON post_tags(post_id);
CREATE INDEX IF NOT EXISTS idx_post_tags_tag_id ON post_tags(tag_id);

-- Community posts indexes (missing partial index)
CREATE INDEX IF NOT EXISTS idx_community_posts_status ON community_posts(status) WHERE status = 'approved';

-- Bookmarks indexes (ensure all exist)
CREATE INDEX IF NOT EXISTS idx_bookmark_folders_user_id ON bookmark_folders(user_id);

-- Users indexes (missing from schema)
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_deleted_at ON users(deleted_at) WHERE deleted_at IS NULL;

-- ============================================================================
-- DONE!
-- ============================================================================

-- Verify tables have RLS enabled:
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';

-- Verify triggers exist:
-- SELECT tgname, tgrelid::regclass FROM pg_trigger WHERE tgname LIKE 'handle_%' OR tgname LIKE 'posts_%' OR tgname LIKE 'on_%';

-- Verify indexes exist:
-- SELECT indexname, tablename FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE 'idx_%' ORDER BY tablename, indexname;
