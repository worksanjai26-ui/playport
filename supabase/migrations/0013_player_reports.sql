-- 0013: Reports and blocks, with a reason, for the team to read in the Admin Console.
-- Players can only add their own. Nobody can read or change them except the server.

CREATE TABLE IF NOT EXISTS public.player_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('REPORT', 'BLOCK')),
  target_type TEXT NOT NULL CHECK (target_type IN ('PLAYER', 'ARENA', 'GROUP')),
  target_id TEXT NOT NULL CHECK (char_length(target_id) BETWEEN 1 AND 100),
  target_name TEXT NOT NULL CHECK (char_length(target_name) BETWEEN 1 AND 200),
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 100),
  details TEXT NOT NULL DEFAULT '' CHECK (char_length(details) <= 500),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'DONE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS player_reports_status_idx ON public.player_reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS player_reports_reporter_idx ON public.player_reports (reporter_id, created_at DESC);

ALTER TABLE public.player_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS player_reports_add_own ON public.player_reports;
CREATE POLICY player_reports_add_own ON public.player_reports
  FOR INSERT TO authenticated WITH CHECK (reporter_id = (SELECT auth.uid()));

REVOKE ALL ON public.player_reports FROM PUBLIC, anon, authenticated;
GRANT INSERT (reporter_id, kind, target_type, target_id, target_name, reason, details) ON public.player_reports TO authenticated;
GRANT ALL ON public.player_reports TO service_role;

-- At most 20 a day from one player.
CREATE OR REPLACE FUNCTION public.limit_player_reports()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT count(*) FROM public.player_reports
      WHERE reporter_id = NEW.reporter_id AND created_at > now() - INTERVAL '1 day') >= 20 THEN
    RAISE EXCEPTION 'Too many reports today';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.limit_player_reports() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS player_reports_limit ON public.player_reports;
CREATE TRIGGER player_reports_limit BEFORE INSERT ON public.player_reports
  FOR EACH ROW EXECUTE FUNCTION public.limit_player_reports();
