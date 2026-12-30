-- 0016: When each player last had PlayPort open, for "Active now" and "Last seen" in chats.
-- Players can only say they're here now. Reading goes through the server, which leaves out
-- anyone who turned off "Show when I'm active".

CREATE TABLE IF NOT EXISTS public.user_presence (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.user_presence ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_presence FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.user_presence TO service_role;

CREATE OR REPLACE FUNCTION public.touch_presence()
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.user_presence (user_id, seen_at)
  SELECT u.id, now() FROM public.users u WHERE u.id = auth.uid()
  ON CONFLICT (user_id) DO UPDATE SET seen_at = now();
$$;
REVOKE ALL ON FUNCTION public.touch_presence() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.touch_presence() TO authenticated;
