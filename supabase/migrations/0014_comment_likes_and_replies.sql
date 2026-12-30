-- 0014: Likes on comments, and replies to comments.
--
-- Replies are one level deep: a reply to a reply joins the same thread.

ALTER TABLE public.community_comments
  ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.community_comments(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS likes_count INTEGER NOT NULL DEFAULT 0 CHECK (likes_count >= 0);

CREATE INDEX IF NOT EXISTS idx_community_comments_parent ON public.community_comments (parent_id);

CREATE TABLE IF NOT EXISTS public.community_comment_likes (
  comment_id UUID NOT NULL REFERENCES public.community_comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (comment_id, user_id)
);

ALTER TABLE public.community_comment_likes ENABLE ROW LEVEL SECURITY;

-- People see and change only their own likes; everyone sees the total on the comment.
DROP POLICY IF EXISTS community_comment_likes_self ON public.community_comment_likes;
CREATE POLICY community_comment_likes_self ON public.community_comment_likes
  FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

REVOKE ALL ON public.community_comment_likes FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.community_comment_likes TO authenticated;
GRANT ALL ON public.community_comment_likes TO service_role;

-- A new comment always starts at 0 likes, and a reply must belong to the same post.
CREATE OR REPLACE FUNCTION public.on_comment_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post UUID;
  v_top UUID;
BEGIN
  NEW.likes_count := 0;
  IF NEW.parent_id IS NOT NULL THEN
    SELECT c.post_id, COALESCE(c.parent_id, c.id) INTO v_post, v_top
    FROM public.community_comments c WHERE c.id = NEW.parent_id;
    IF v_post IS DISTINCT FROM NEW.post_id THEN
      RAISE EXCEPTION 'That comment was deleted.';
    END IF;
    NEW.parent_id := v_top;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.on_comment_before_insert() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_comment_before_insert ON public.community_comments;
CREATE TRIGGER trg_comment_before_insert BEFORE INSERT ON public.community_comments
  FOR EACH ROW EXECUTE FUNCTION public.on_comment_before_insert();

-- Keeps the total on the comment right.
CREATE OR REPLACE FUNCTION public.on_comment_like_changed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.community_comments SET likes_count = likes_count + 1 WHERE id = NEW.comment_id;
  ELSE
    UPDATE public.community_comments SET likes_count = GREATEST(0, likes_count - 1) WHERE id = OLD.comment_id;
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.on_comment_like_changed() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_comment_like_changed ON public.community_comment_likes;
CREATE TRIGGER trg_comment_like_changed AFTER INSERT OR DELETE ON public.community_comment_likes
  FOR EACH ROW EXECUTE FUNCTION public.on_comment_like_changed();
