-- 0010: Open games. A player hosts a game at an arena, others join it, and
-- everyone in it shares a group chat.
--
-- Nothing here takes money: the host books and pays for the slot as usual and
-- the app only shows each player's share. All changes go through the functions
-- below, so the number of places can never be passed, even if two people tap
-- Join at the same moment.

-- Group chats, and small grey notes such as "Asha joined".
ALTER TABLE public.conversations DROP CONSTRAINT IF EXISTS conversations_kind_check;
ALTER TABLE public.conversations
  ADD CONSTRAINT conversations_kind_check CHECK (kind IN ('ARENA', 'DIRECT', 'GROUP'));
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS is_note BOOLEAN NOT NULL DEFAULT FALSE;

-- Only the functions below may write notes, so nobody can fake one.
DROP POLICY IF EXISTS messages_no_fake_notes ON public.messages;
CREATE POLICY messages_no_fake_notes ON public.messages
  AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT is_note);

CREATE TABLE IF NOT EXISTS public.games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL UNIQUE REFERENCES public.conversations(id) ON DELETE CASCADE,
  sport TEXT NOT NULL CHECK (length(sport) BETWEEN 2 AND 30),
  start_at TIMESTAMPTZ NOT NULL,
  hours INTEGER NOT NULL CHECK (hours BETWEEN 1 AND 4),
  spots INTEGER NOT NULL CHECK (spots BETWEEN 2 AND 30),
  total_cost INTEGER NOT NULL CHECK (total_cost BETWEEN 0 AND 100000),
  note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 200),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CANCELLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.game_players (
  game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (game_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_games_start ON public.games (start_at) WHERE status = 'OPEN';
CREATE INDEX IF NOT EXISTS idx_games_venue ON public.games (venue_id, start_at);
CREATE INDEX IF NOT EXISTS idx_game_players_user ON public.game_players (user_id);

ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS games_read ON public.games;
CREATE POLICY games_read ON public.games FOR SELECT TO authenticated USING (TRUE);
DROP POLICY IF EXISTS game_players_read ON public.game_players;
CREATE POLICY game_players_read ON public.game_players FOR SELECT TO authenticated USING (TRUE);

REVOKE ALL ON public.games, public.game_players FROM anon, authenticated;
GRANT SELECT ON public.games, public.game_players TO authenticated;
GRANT ALL ON public.games, public.game_players TO service_role;

-- The signed-in player, or an error when signed out or suspended.
CREATE OR REPLACE FUNCTION public.game_actor()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID := auth.uid();
BEGIN
  IF v_me IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.users u WHERE u.id = v_me AND u.account_status = 'ACTIVE' AND u.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Log in to do this.' USING ERRCODE = '28000';
  END IF;
  RETURN v_me;
END;
$$;
REVOKE ALL ON FUNCTION public.game_actor() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.host_game(
  p_venue_id UUID,
  p_sport TEXT,
  p_start_at TIMESTAMPTZ,
  p_hours INTEGER,
  p_spots INTEGER,
  p_total_cost INTEGER,
  p_note TEXT,
  p_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID := public.game_actor();
  v_chat UUID;
  v_game UUID;
BEGIN
  IF p_start_at <= NOW() OR p_start_at > NOW() + INTERVAL '15 days' THEN
    RAISE EXCEPTION 'Pick a time in the next two weeks.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.venues v WHERE v.id = p_venue_id AND v.is_active AND v.approval_status = 'APPROVED'
  ) THEN
    RAISE EXCEPTION 'This arena isn''t open for games.';
  END IF;
  -- One person can't fill the list with games.
  PERFORM pg_advisory_xact_lock(hashtext('host_game:' || v_me::TEXT));
  IF (SELECT COUNT(*) FROM public.games g WHERE g.host_id = v_me AND g.status = 'OPEN' AND g.start_at > NOW()) >= 5 THEN
    RAISE EXCEPTION 'You can host 5 games at a time.';
  END IF;

  INSERT INTO public.conversations (kind, venue_id, title)
  VALUES ('GROUP', p_venue_id, LEFT(TRIM(p_name), 40)) RETURNING id INTO v_chat;
  INSERT INTO public.conversation_participants (conversation_id, user_id) VALUES (v_chat, v_me);
  INSERT INTO public.games (host_id, venue_id, conversation_id, sport, start_at, hours, spots, total_cost, note)
  VALUES (v_me, p_venue_id, v_chat, TRIM(p_sport), p_start_at, p_hours, p_spots, p_total_cost, TRIM(COALESCE(p_note, '')))
  RETURNING id INTO v_game;
  INSERT INTO public.game_players (game_id, user_id) VALUES (v_game, v_me);
  INSERT INTO public.messages (conversation_id, sender_id, body, is_note)
  SELECT v_chat, v_me, u.full_name || ' created the game', TRUE FROM public.users u WHERE u.id = v_me;
  RETURN v_game;
END;
$$;

CREATE OR REPLACE FUNCTION public.join_game(p_game_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID := public.game_actor();
  v_game public.games%ROWTYPE;
BEGIN
  -- The lock makes two people going for the last place take turns.
  SELECT * INTO v_game FROM public.games WHERE id = p_game_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'This game isn''t here any more.'; END IF;
  IF v_game.status = 'CANCELLED' THEN RAISE EXCEPTION 'The host cancelled this game.'; END IF;
  IF v_game.start_at <= NOW() THEN RAISE EXCEPTION 'This game has already started.'; END IF;
  IF EXISTS (SELECT 1 FROM public.game_players WHERE game_id = p_game_id AND user_id = v_me) THEN RETURN; END IF;
  IF (SELECT COUNT(*) FROM public.game_players WHERE game_id = p_game_id) >= v_game.spots THEN
    RAISE EXCEPTION 'This game is full.';
  END IF;

  INSERT INTO public.game_players (game_id, user_id) VALUES (p_game_id, v_me);
  INSERT INTO public.conversation_participants (conversation_id, user_id)
  VALUES (v_game.conversation_id, v_me) ON CONFLICT DO NOTHING;
  INSERT INTO public.messages (conversation_id, sender_id, body, is_note)
  SELECT v_game.conversation_id, v_me, u.full_name || ' joined', TRUE FROM public.users u WHERE u.id = v_me;
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_game(p_game_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID := public.game_actor();
  v_game public.games%ROWTYPE;
BEGIN
  SELECT * INTO v_game FROM public.games WHERE id = p_game_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'This game isn''t here any more.'; END IF;
  IF v_game.host_id = v_me THEN RAISE EXCEPTION 'You''re the host. Cancel the game instead.'; END IF;
  IF v_game.start_at <= NOW() THEN RAISE EXCEPTION 'This game has already started.'; END IF;
  DELETE FROM public.game_players WHERE game_id = p_game_id AND user_id = v_me;
  IF NOT FOUND THEN RETURN; END IF;

  INSERT INTO public.messages (conversation_id, sender_id, body, is_note)
  SELECT v_game.conversation_id, v_me, u.full_name || ' left', TRUE FROM public.users u WHERE u.id = v_me;
  DELETE FROM public.conversation_participants WHERE conversation_id = v_game.conversation_id AND user_id = v_me;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_game(p_game_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID := public.game_actor();
  v_game public.games%ROWTYPE;
BEGIN
  SELECT * INTO v_game FROM public.games WHERE id = p_game_id FOR UPDATE;
  IF NOT FOUND OR v_game.host_id <> v_me THEN RAISE EXCEPTION 'Only the host can cancel this game.'; END IF;
  IF v_game.start_at <= NOW() THEN RAISE EXCEPTION 'This game has already started.'; END IF;
  IF v_game.status = 'CANCELLED' THEN RETURN; END IF;
  UPDATE public.games SET status = 'CANCELLED' WHERE id = p_game_id;
  INSERT INTO public.messages (conversation_id, sender_id, body, is_note)
  SELECT v_game.conversation_id, v_me, u.full_name || ' cancelled the game', TRUE FROM public.users u WHERE u.id = v_me;
END;
$$;

CREATE OR REPLACE FUNCTION public.rename_game_chat(p_game_id UUID, p_name TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID := public.game_actor();
  v_name TEXT := TRIM(COALESCE(p_name, ''));
  v_chat UUID;
BEGIN
  IF length(v_name) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Use 1 to 40 letters for the name.'; END IF;
  SELECT g.conversation_id INTO v_chat
  FROM public.games g JOIN public.game_players p ON p.game_id = g.id AND p.user_id = v_me
  WHERE g.id = p_game_id;
  IF v_chat IS NULL THEN RAISE EXCEPTION 'Only players in this game can rename the chat.'; END IF;
  UPDATE public.conversations SET title = v_name WHERE id = v_chat;
  INSERT INTO public.messages (conversation_id, sender_id, body, is_note)
  SELECT v_chat, v_me, u.full_name || ' named the chat "' || v_name || '"', TRUE FROM public.users u WHERE u.id = v_me;
END;
$$;

REVOKE ALL ON FUNCTION
  public.host_game(UUID, TEXT, TIMESTAMPTZ, INTEGER, INTEGER, INTEGER, TEXT, TEXT),
  public.join_game(UUID), public.leave_game(UUID), public.cancel_game(UUID), public.rename_game_chat(UUID, TEXT)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  public.host_game(UUID, TEXT, TIMESTAMPTZ, INTEGER, INTEGER, INTEGER, TEXT, TEXT),
  public.join_game(UUID), public.leave_game(UUID), public.cancel_game(UUID), public.rename_game_chat(UUID, TEXT)
TO authenticated;
