-- 0015: Report a post or a comment, block a person, and delete comments on your own post.
-- Run after 0014.

-- ---------------------------------------------------------
-- Blocks: your own list, seen only by you
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_blocks_self ON public.user_blocks;
CREATE POLICY user_blocks_self ON public.user_blocks
  FOR ALL TO authenticated USING (auth.uid() = blocker_id) WITH CHECK (auth.uid() = blocker_id);
REVOKE ALL ON public.user_blocks FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;

-- Someone you blocked can't comment on your posts.
CREATE OR REPLACE FUNCTION public.on_comment_check_block()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.community_posts p
    JOIN public.user_blocks b ON b.blocker_id = p.author_id AND b.blocked_id = NEW.author_id
    WHERE p.id = NEW.post_id
  ) THEN
    RAISE EXCEPTION 'You can''t comment on this post.';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.on_comment_check_block() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_comment_check_block ON public.community_comments;
CREATE TRIGGER trg_comment_check_block BEFORE INSERT ON public.community_comments
  FOR EACH ROW EXECUTE FUNCTION public.on_comment_check_block();

-- You can delete any comment on your own post.
DROP POLICY IF EXISTS community_comments_delete_own_post ON public.community_comments;
CREATE POLICY community_comments_delete_own_post ON public.community_comments
  FOR DELETE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.community_posts p WHERE p.id = post_id AND p.author_id = auth.uid())
  );

-- ---------------------------------------------------------
-- Reports: written through the function below, read only by the Admin Console
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('POST', 'COMMENT')),
  target_id UUID NOT NULL,
  author_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  body TEXT NOT NULL DEFAULT '',
  photo_url TEXT,
  reason TEXT NOT NULL CHECK (length(reason) BETWEEN 2 AND 60),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'REMOVED', 'KEPT')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (reporter_id, target_type, target_id)
);
CREATE INDEX IF NOT EXISTS idx_content_reports_open ON public.content_reports (created_at DESC) WHERE status = 'OPEN';
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.content_reports FROM anon, authenticated;
GRANT ALL ON public.content_reports TO service_role;

-- Copies what was written, so nobody can report made-up words. Reporting twice counts once.
CREATE OR REPLACE FUNCTION public.report_content(p_type TEXT, p_id UUID, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID := auth.uid();
  v_author UUID;
  v_body TEXT;
  v_photo TEXT;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Log in to do this.' USING ERRCODE = '28000';
  END IF;
  IF p_type = 'POST' THEN
    SELECT author_id, caption, media_url INTO v_author, v_body, v_photo FROM public.community_posts WHERE id = p_id;
  ELSE
    SELECT author_id, body INTO v_author, v_body FROM public.community_comments WHERE id = p_id;
  END IF;
  IF v_author IS NULL THEN
    RAISE EXCEPTION 'This was already deleted.';
  END IF;
  IF v_author = v_me THEN
    RAISE EXCEPTION 'You can''t report yourself.';
  END IF;
  INSERT INTO public.content_reports (reporter_id, target_type, target_id, author_id, body, photo_url, reason)
  VALUES (v_me, p_type, p_id, v_author, v_body, v_photo, p_reason)
  ON CONFLICT (reporter_id, target_type, target_id) DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.report_content(TEXT, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.report_content(TEXT, UUID, TEXT) TO authenticated;
