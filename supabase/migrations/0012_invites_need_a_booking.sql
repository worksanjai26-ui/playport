-- 0012: Only someone who has paid for a booking can invite players. A game is
-- always one booking: the arena, time and price come from it, never from the
-- app. If the booking is cancelled, so is the game.

ALTER TABLE public.games ADD COLUMN IF NOT EXISTS booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL;
-- One open invite per booking. After cancelling it, the host can publish again.
CREATE UNIQUE INDEX IF NOT EXISTS idx_games_one_open_per_booking ON public.games (booking_id) WHERE status = 'OPEN';

-- The old way, where anyone could host at any time.
DROP FUNCTION IF EXISTS public.host_game(UUID, TEXT, TIMESTAMPTZ, INTEGER, INTEGER, INTEGER, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.publish_invite(p_booking_id UUID, p_sport TEXT, p_spots INTEGER, p_note TEXT, p_name TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID := public.game_actor();
  v_booking public.bookings%ROWTYPE;
  v_start TIMESTAMPTZ;
  v_end TIMESTAMPTZ;
  v_capacity INTEGER;
  v_model TEXT;
  v_places INTEGER;
  v_chat UUID;
  v_game UUID;
BEGIN
  -- The lock keeps two quick taps from publishing twice.
  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id AND customer_id = v_me FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pick one of your own bookings.'; END IF;
  IF v_booking.status <> 'CONFIRMED' OR NOT EXISTS (
    SELECT 1 FROM public.payments p WHERE p.booking_id = p_booking_id AND p.status = 'CAPTURED'
  ) THEN
    RAISE EXCEPTION 'Only a paid and confirmed booking can have an invite.';
  END IF;

  SELECT i.start_at, i.end_at, r.capacity INTO v_start, v_end, v_capacity
  FROM public.booking_items i JOIN public.venue_resources r ON r.id = i.resource_id
  WHERE i.booking_id = p_booking_id ORDER BY i.start_at LIMIT 1;
  IF v_start IS NULL OR v_start <= NOW() THEN RAISE EXCEPTION 'This game has already started.'; END IF;

  -- A booked court holds everyone who fits; per-person prices only let in those paid for.
  v_model := v_booking.price_breakdown->>'pricing_model';
  v_places := LEAST(30, CASE
    WHEN v_model IN ('HOURLY', 'COURT_HOURLY', 'PER_GAME') THEN v_capacity
    WHEN v_model = 'PER_PERSON' THEN LEAST(v_booking.participant_count, v_capacity)
    ELSE 1
  END);
  IF v_places < 2 THEN RAISE EXCEPTION 'This booking is for one person.'; END IF;
  IF p_spots IS NULL OR p_spots < 2 OR p_spots > v_places THEN
    RAISE EXCEPTION 'Players must be 2 to % for this booking.', v_places;
  END IF;
  IF EXISTS (SELECT 1 FROM public.games g WHERE g.booking_id = p_booking_id AND g.status = 'OPEN') THEN
    RAISE EXCEPTION 'You already published an invite for this booking.';
  END IF;

  INSERT INTO public.conversations (kind, venue_id, title)
  VALUES ('GROUP', v_booking.venue_id, LEFT(TRIM(p_name), 40)) RETURNING id INTO v_chat;
  INSERT INTO public.conversation_participants (conversation_id, user_id) VALUES (v_chat, v_me);
  INSERT INTO public.games (host_id, booking_id, venue_id, conversation_id, sport, start_at, hours, spots, total_cost, note)
  VALUES (
    v_me, p_booking_id, v_booking.venue_id, v_chat, TRIM(p_sport), v_start,
    LEAST(4, GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_end - v_start)) / 3600)::INTEGER)),
    p_spots, ROUND(v_booking.total_amount)::INTEGER, TRIM(COALESCE(p_note, ''))
  ) RETURNING id INTO v_game;
  INSERT INTO public.game_players (game_id, user_id) VALUES (v_game, v_me);
  INSERT INTO public.messages (conversation_id, sender_id, body, is_note)
  SELECT v_chat, v_me, u.full_name || ' created the game', TRUE FROM public.users u WHERE u.id = v_me;
  RETURN v_game;
END;
$$;
REVOKE ALL ON FUNCTION public.publish_invite(UUID, TEXT, INTEGER, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_invite(UUID, TEXT, INTEGER, TEXT, TEXT) TO authenticated;

-- A cancelled booking takes its game down and tells everyone in the chat.
CREATE OR REPLACE FUNCTION public.cancel_game_with_booking()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  WITH off AS (
    UPDATE public.games SET status = 'CANCELLED'
    WHERE booking_id = NEW.id AND status = 'OPEN' AND start_at > NOW()
    RETURNING conversation_id, host_id
  )
  INSERT INTO public.messages (conversation_id, sender_id, body, is_note)
  SELECT conversation_id, host_id, 'The arena booking was cancelled, so this game is off', TRUE FROM off;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.cancel_game_with_booking() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_cancel_game_with_booking ON public.bookings;
CREATE TRIGGER trg_cancel_game_with_booking
  AFTER UPDATE OF status ON public.bookings
  FOR EACH ROW WHEN (NEW.status IN ('CANCELLED', 'EXPIRED', 'REJECTED') AND OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.cancel_game_with_booking();
