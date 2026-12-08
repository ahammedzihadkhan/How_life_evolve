-- ============================================================================
-- How Life Evolves: Database Triggers, Counter Sync & Storage Buckets
-- Run after 001_initial_schema.sql
-- ============================================================================

-- 1. Automatic updated_at timestamp helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_quiz_attempts_updated_at ON public.quiz_attempts;
CREATE TRIGGER trg_quiz_attempts_updated_at
  BEFORE UPDATE ON public.quiz_attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_blog_posts_updated_at ON public.blog_posts;
CREATE TRIGGER trg_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Auto-provision profile + user_preferences whenever an auth.users row is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  raw_role text := COALESCE(NEW.raw_user_meta_data ->> 'role', 'member');
  safe_role text := CASE WHEN raw_role = 'blogger' THEN 'blogger' ELSE 'member' END;
  raw_name text := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''), split_part(COALESCE(NEW.email, 'member'), '@', 1));
  raw_handle text := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'handle'), ''),
    '@' || regexp_replace(lower(raw_name), '[^a-z0-9]+', '_', 'g') || '_' || right(NEW.id::text, 4)
  );
  raw_bio text := COALESCE(NEW.raw_user_meta_data ->> 'bio', '');
  raw_color text := COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'avatar_color', ''), '#0f766e');
BEGIN
  INSERT INTO public.profiles (id, handle, display_name, bio, avatar_color, role)
  VALUES (NEW.id, raw_handle, raw_name, raw_bio, raw_color, safe_role)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Keep commons_posts reaction counters synced automatically
CREATE OR REPLACE FUNCTION public.sync_commons_reaction_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target_type text;
  v_target_id text;
  v_post_id bigint;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_target_type := OLD.target_type;
    v_target_id := OLD.target_id;
  ELSE
    v_target_type := NEW.target_type;
    v_target_id := NEW.target_id;
  END IF;

  IF v_target_type = 'commons' AND v_target_id ~ '^[0-9]+$' THEN
    v_post_id := v_target_id::bigint;
    UPDATE public.commons_posts
    SET
      like_count = (
        SELECT count(*)::integer FROM public.post_reactions
        WHERE target_type = 'commons' AND target_id = v_target_id AND reaction_type = 'like'
      ),
      brain_count = (
        SELECT count(*)::integer FROM public.post_reactions
        WHERE target_type = 'commons' AND target_id = v_target_id AND reaction_type = 'brain'
      )
    WHERE id = v_post_id;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_commons_reaction_counts ON public.post_reactions;
CREATE TRIGGER trg_sync_commons_reaction_counts
  AFTER INSERT OR DELETE ON public.post_reactions
  FOR EACH ROW EXECUTE FUNCTION public.sync_commons_reaction_counts();

-- 4. Keep commons_posts comment counter synced automatically
CREATE OR REPLACE FUNCTION public.sync_commons_comment_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target_type text;
  v_target_id text;
  v_post_id bigint;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_target_type := OLD.target_type;
    v_target_id := OLD.target_id;
  ELSE
    v_target_type := NEW.target_type;
    v_target_id := NEW.target_id;
  END IF;

  IF v_target_type = 'commons' AND v_target_id ~ '^[0-9]+$' THEN
    v_post_id := v_target_id::bigint;
    UPDATE public.commons_posts
    SET comment_count = (
      SELECT count(*)::integer FROM public.comments
      WHERE target_type = 'commons' AND target_id = v_target_id AND deleted_at IS NULL
    )
    WHERE id = v_post_id;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_commons_comment_count ON public.comments;
CREATE TRIGGER trg_sync_commons_comment_count
  AFTER INSERT OR UPDATE OR DELETE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.sync_commons_comment_count();

-- 5. Storage Buckets & RLS Policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'commons-media',
    'commons-media',
    true,
    15728640,
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/webm']
  ),
  (
    'avatars',
    'avatars',
    true,
    2097152,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "commons_media_public_read" ON storage.objects;
CREATE POLICY "commons_media_public_read" ON storage.objects
  FOR SELECT USING (bucket_id IN ('commons-media', 'avatars'));

DROP POLICY IF EXISTS "commons_media_owner_insert" ON storage.objects;
CREATE POLICY "commons_media_owner_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('commons-media', 'avatars')
    AND (SELECT auth.uid()) IS NOT NULL
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "commons_media_owner_update" ON storage.objects;
CREATE POLICY "commons_media_owner_update" ON storage.objects
  FOR UPDATE USING (
    bucket_id IN ('commons-media', 'avatars')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "commons_media_owner_delete" ON storage.objects;
CREATE POLICY "commons_media_owner_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id IN ('commons-media', 'avatars')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );
