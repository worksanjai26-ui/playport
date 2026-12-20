-- PlayPort Migration 0004: Security fixes (Phase 1 of the backend plan)
--
-- 1. Booking + payment functions act as the *signed-in* user (auth.uid()),
--    never a customer id passed in by the caller, and anon cannot call them.
-- 2. Idempotency keys are scoped per customer.
-- 3. Messaging RLS rewritten: the old policies compared a column with itself
--    (always true) and let anyone add themselves to any conversation.
-- 4. Users can only edit their own safe profile columns (not account_status).
-- 5. Housekeeping functions are no longer callable from the public API.
--
-- Also fixes `booking_id` / `status` name clashes between RETURNS TABLE
-- columns and table columns inside the two booking functions.

-- =========================================================
-- 1. BOOKING FUNCTIONS: ACT AS auth.uid()
-- =========================================================

DROP FUNCTION IF EXISTS public.create_booking_with_hold(
  UUID, UUID, UUID, UUID, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER, TEXT, INTEGER
);
DROP FUNCTION IF EXISTS public.confirm_test_booking_payment(UUID, UUID, BOOLEAN);

-- Idempotency keys only need to be unique per customer.
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_idempotency_key_key;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_customer_idempotency_key UNIQUE (customer_id, idempotency_key);

ALTER TABLE public.slot_reservations DROP CONSTRAINT IF EXISTS slot_reservations_idempotency_key_key;
ALTER TABLE public.slot_reservations
  ADD CONSTRAINT slot_reservations_customer_idempotency_key UNIQUE (customer_id, idempotency_key);

CREATE OR REPLACE FUNCTION public.create_booking_with_hold(
  p_venue_id UUID,
  p_resource_id UUID,
  p_pricing_rule_id UUID,
  p_start_at TIMESTAMPTZ,
  p_end_at TIMESTAMPTZ,
  p_participant_count INTEGER,
  p_idempotency_key TEXT,
  p_hold_minutes INTEGER DEFAULT 10
)
RETURNS TABLE (
  booking_id UUID,
  booking_reference TEXT,
  status TEXT,
  base_amount NUMERIC,
  fees_amount NUMERIC,
  total_amount NUMERIC,
  hold_expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_customer UUID := auth.uid();
  v_existing RECORD;
  v_venue RECORD;
  v_resource RECORD;
  v_rule RECORD;
  v_commission RECORD;
  v_duration_hours NUMERIC;
  v_unit_price NUMERIC;
  v_base_amount NUMERIC;
  v_convenience_fee NUMERIC;
  v_gst_amount NUMERIC;
  v_fees_amount NUMERIC;
  v_total_amount NUMERIC;
  v_commission_pct NUMERIC;
  v_platform_commission NUMERIC;
  v_owner_earnings NUMERIC;
  v_booking_id UUID;
  v_ref TEXT;
  v_expires TIMESTAMPTZ;
  v_local_start TIME;
  v_local_dow INTEGER;
BEGIN
  IF v_customer IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = v_customer AND u.account_status = 'ACTIVE' AND u.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Account is not active';
  END IF;

  IF p_idempotency_key IS NULL OR length(trim(p_idempotency_key)) < 8 THEN
    RAISE EXCEPTION 'A valid idempotency key is required';
  END IF;

  IF p_end_at <= p_start_at THEN
    RAISE EXCEPTION 'Booking end must be after its start';
  END IF;

  IF p_start_at < NOW() - INTERVAL '5 minutes' THEN
    RAISE EXCEPTION 'Booking start is in the past';
  END IF;

  IF p_participant_count IS NULL OR p_participant_count < 1 OR p_participant_count > 200 THEN
    RAISE EXCEPTION 'Invalid participant count';
  END IF;

  -- 1. Idempotency check (this customer's own key only)
  SELECT b.id, b.booking_reference, b.status, b.base_amount, b.fees_amount, b.total_amount, b.hold_expires_at
  INTO v_existing
  FROM public.bookings b
  WHERE b.customer_id = v_customer AND b.idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN QUERY SELECT v_existing.id, v_existing.booking_reference, v_existing.status,
      v_existing.base_amount, v_existing.fees_amount, v_existing.total_amount, v_existing.hold_expires_at;
    RETURN;
  END IF;

  -- 2. Release expired holds before checking slot availability
  PERFORM public.release_expired_booking_holds();

  -- 3. Lock the resource row to serialize concurrent booking checks
  SELECT * INTO v_resource
  FROM public.venue_resources vr
  WHERE vr.id = p_resource_id AND vr.venue_id = p_venue_id AND vr.is_active = TRUE AND vr.deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected resource is unavailable or inactive';
  END IF;

  -- 4. Verify venue is approved & active
  SELECT * INTO v_venue
  FROM public.venues v
  WHERE v.id = p_venue_id AND v.approval_status = 'APPROVED' AND v.is_active = TRUE AND v.deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venue is not approved for booking';
  END IF;

  -- 5. Verify availability blocks do not overlap
  IF EXISTS (
    SELECT 1 FROM public.availability_blocks ab
    WHERE ab.venue_id = p_venue_id
      AND (ab.resource_id IS NULL OR ab.resource_id = p_resource_id)
      AND tstzrange(ab.start_at, ab.end_at, '[)') && tstzrange(p_start_at, p_end_at, '[)')
  ) THEN
    RAISE EXCEPTION 'Selected time slot is blocked by the venue';
  END IF;

  -- 6. Server-side price calculation (never trust frontend prices)
  SELECT * INTO v_rule
  FROM public.pricing_rules pr
  WHERE pr.id = p_pricing_rule_id AND pr.venue_id = p_venue_id AND pr.is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Applicable pricing rule not found';
  END IF;

  v_local_start := (p_start_at AT TIME ZONE COALESCE(v_venue.timezone, 'Asia/Kolkata'))::TIME;
  v_local_dow := EXTRACT(DOW FROM (p_start_at AT TIME ZONE COALESCE(v_venue.timezone, 'Asia/Kolkata')))::INTEGER;

  v_unit_price := v_rule.base_price;
  IF v_local_dow IN (0, 6) AND v_rule.weekend_price IS NOT NULL THEN
    v_unit_price := v_rule.weekend_price;
  ELSIF v_rule.peak_hour_price IS NOT NULL AND v_rule.peak_start_time IS NOT NULL AND v_rule.peak_end_time IS NOT NULL
        AND v_local_start >= v_rule.peak_start_time AND v_local_start < v_rule.peak_end_time THEN
    v_unit_price := v_rule.peak_hour_price;
  ELSIF v_rule.off_peak_price IS NOT NULL THEN
    v_unit_price := v_rule.off_peak_price;
  END IF;

  v_duration_hours := GREATEST(EXTRACT(EPOCH FROM (p_end_at - p_start_at)) / 3600.0, 1);

  IF v_rule.pricing_model IN ('HOURLY', 'COURT_HOURLY') THEN
    v_base_amount := ROUND(v_unit_price * v_duration_hours, 2);
  ELSIF v_rule.pricing_model = 'PER_PERSON' THEN
    v_base_amount := ROUND(v_unit_price * p_participant_count, 2);
  ELSE
    v_base_amount := ROUND(v_unit_price, 2);
  END IF;

  -- 7. Fetch active commission config
  SELECT * INTO v_commission
  FROM public.commission_settings cs
  WHERE cs.is_active = TRUE AND (cs.category_id = v_venue.category_id OR cs.is_default = TRUE)
  ORDER BY (cs.category_id IS NOT NULL) DESC, cs.created_at DESC
  LIMIT 1;

  v_commission_pct := COALESCE(v_commission.platform_commission_percent, 10.00);
  v_convenience_fee := COALESCE(v_commission.convenience_fee_flat, 25.00);
  v_gst_amount := ROUND(v_convenience_fee * (COALESCE(v_commission.gst_percent, 18.00) / 100.0), 2);
  v_fees_amount := v_convenience_fee + v_gst_amount;
  v_total_amount := v_base_amount + v_fees_amount;
  v_platform_commission := ROUND(v_base_amount * (v_commission_pct / 100.0), 2);
  v_owner_earnings := v_base_amount - v_platform_commission;

  v_expires := NOW() + make_interval(mins => GREATEST(p_hold_minutes, 5));
  v_ref := 'PP-' || TO_CHAR(NOW(), 'YYMMDD') || '-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 6));

  INSERT INTO public.bookings (
    booking_reference, customer_id, venue_id, status, participant_count,
    base_amount, fees_amount, discount_amount, total_amount,
    commission_percent, platform_commission_amount, owner_earnings_amount,
    price_breakdown, commission_snapshot, display_timezone, idempotency_key, hold_expires_at
  )
  VALUES (
    v_ref, v_customer, p_venue_id, 'PENDING_PAYMENT', p_participant_count,
    v_base_amount, v_fees_amount, 0, v_total_amount,
    v_commission_pct, v_platform_commission, v_owner_earnings,
    jsonb_build_object(
      'pricing_model', v_rule.pricing_model,
      'unit_price', v_unit_price,
      'duration_hours', v_duration_hours,
      'convenience_fee', v_convenience_fee,
      'gst_on_fee', v_gst_amount
    ),
    jsonb_build_object(
      'commission_percent', v_commission_pct,
      'platform_commission_amount', v_platform_commission,
      'owner_earnings_amount', v_owner_earnings
    ),
    COALESCE(v_venue.timezone, 'Asia/Kolkata'),
    p_idempotency_key,
    v_expires
  )
  RETURNING id INTO v_booking_id;

  -- 8. Insert booking_item; GiST exclusion constraint prevents overlapping active slots atomically
  INSERT INTO public.booking_items (
    booking_id, resource_id, pricing_rule_id, start_at, end_at, unit_price, quantity, subtotal, lock_status
  )
  VALUES (
    v_booking_id, p_resource_id, p_pricing_rule_id, p_start_at, p_end_at, v_unit_price,
    CASE WHEN v_rule.pricing_model = 'PER_PERSON' THEN p_participant_count ELSE 1 END,
    v_base_amount, 'ACTIVE'
  );

  RETURN QUERY SELECT v_booking_id, v_ref, 'PENDING_PAYMENT'::TEXT, v_base_amount, v_fees_amount, v_total_amount, v_expires;
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_test_booking_payment(
  p_booking_id UUID,
  p_simulate_success BOOLEAN DEFAULT TRUE
)
RETURNS TABLE (
  booking_id UUID,
  booking_status TEXT,
  payment_status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_customer UUID := auth.uid();
  v_booking RECORD;
  v_venue RECORD;
  v_next_status TEXT;
BEGIN
  IF v_customer IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO v_booking
  FROM public.bookings b
  WHERE b.id = p_booking_id AND b.customer_id = v_customer
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF v_booking.status <> 'PENDING_PAYMENT' THEN
    RAISE EXCEPTION 'Booking is in status % and cannot be paid', v_booking.status;
  END IF;

  IF v_booking.hold_expires_at IS NOT NULL AND v_booking.hold_expires_at < NOW() THEN
    UPDATE public.booking_items bi SET lock_status = 'RELEASED' WHERE bi.booking_id = p_booking_id;
    UPDATE public.bookings b SET status = 'EXPIRED' WHERE b.id = p_booking_id;
    RAISE EXCEPTION 'Booking hold expired; slot has been released';
  END IF;

  SELECT * INTO v_venue FROM public.venues v WHERE v.id = v_booking.venue_id;

  IF NOT p_simulate_success THEN
    INSERT INTO public.payments (booking_id, provider, is_test_transaction, amount, status, raw_payload)
    VALUES (p_booking_id, 'SIMULATED_GATEWAY', TRUE, v_booking.total_amount, 'FAILED', '{"mode":"test_failure"}'::jsonb);

    UPDATE public.booking_items bi SET lock_status = 'RELEASED' WHERE bi.booking_id = p_booking_id;
    UPDATE public.bookings b
      SET status = 'CANCELLED', cancellation_reason = 'Simulated test payment failed'
      WHERE b.id = p_booking_id;
    RETURN QUERY SELECT p_booking_id, 'CANCELLED'::TEXT, 'FAILED'::TEXT;
    RETURN;
  END IF;

  v_next_status := CASE WHEN v_venue.booking_mode = 'APPROVAL_REQUIRED' THEN 'PENDING_APPROVAL' ELSE 'CONFIRMED' END;

  INSERT INTO public.payments (
    booking_id, provider, is_test_transaction, provider_order_id, provider_payment_id, amount, status, raw_payload
  )
  VALUES (
    p_booking_id, 'SIMULATED_GATEWAY', TRUE,
    'TEST_ORD_' || SUBSTRING(REPLACE(p_booking_id::TEXT, '-', '') FROM 1 FOR 10),
    'TEST_PAY_' || SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 10),
    v_booking.total_amount, 'CAPTURED', '{"mode":"test_success"}'::jsonb
  );

  UPDATE public.bookings b
    SET status = v_next_status, hold_expires_at = NULL
    WHERE b.id = p_booking_id;

  IF v_next_status = 'CONFIRMED' THEN
    UPDATE public.venues v SET total_bookings = v.total_bookings + 1 WHERE v.id = v_booking.venue_id;
  END IF;

  RETURN QUERY SELECT p_booking_id, v_next_status, 'CAPTURED'::TEXT;
END;
$$;

-- Signed-in users only. (Postgres grants EXECUTE to PUBLIC by default.)
REVOKE ALL ON FUNCTION public.create_booking_with_hold(
  UUID, UUID, UUID, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER, TEXT, INTEGER
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_booking_with_hold(
  UUID, UUID, UUID, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER, TEXT, INTEGER
) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.confirm_test_booking_payment(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_test_booking_payment(UUID, BOOLEAN)
  TO authenticated, service_role;

-- Internal housekeeping: called from inside create_booking_with_hold (definer
-- context) and later by a scheduled job. Not part of the public API.
REVOKE ALL ON FUNCTION public.release_expired_booking_holds() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_expired_booking_holds() TO service_role;

-- NOTE: confirm_test_booking_payment is a SIMULATED gateway: any signed-in
-- customer can "pay" for their own booking. Replace it with Razorpay
-- order + signature verification (Phase 5) and drop this function before launch.

-- =========================================================
-- 2. MESSAGING: HELPERS + REWRITTEN POLICIES
-- =========================================================

CREATE OR REPLACE FUNCTION public.is_conversation_participant(p_conversation_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_participants cp
    WHERE cp.conversation_id = p_conversation_id AND cp.user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_conversation_participant(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(UUID) TO authenticated, service_role;

DROP POLICY IF EXISTS conversations_participant_read ON public.conversations;
DROP POLICY IF EXISTS conversations_authenticated_create ON public.conversations;
DROP POLICY IF EXISTS participants_read_own ON public.conversation_participants;
DROP POLICY IF EXISTS participants_manage_own ON public.conversation_participants;
DROP POLICY IF EXISTS participants_update_own ON public.conversation_participants;
DROP POLICY IF EXISTS messages_participant_read ON public.messages;
DROP POLICY IF EXISTS messages_participant_send ON public.messages;

CREATE POLICY conversations_participant_read ON public.conversations
  FOR SELECT USING (
    public.is_conversation_participant(conversations.id) OR public.is_admin(auth.uid())
  );

-- Conversations and their participants are created only by the
-- start_direct_conversation() function below (or by the service role for
-- arena chats), never straight from the browser.
REVOKE INSERT, UPDATE, DELETE ON public.conversations FROM anon, authenticated;
REVOKE INSERT, DELETE ON public.conversation_participants FROM anon, authenticated;

CREATE POLICY participants_read_same_conversation ON public.conversation_participants
  FOR SELECT USING (
    conversation_participants.user_id = auth.uid()
    OR public.is_conversation_participant(conversation_participants.conversation_id)
  );

-- A participant may only change their own read-state columns.
REVOKE UPDATE ON public.conversation_participants FROM anon, authenticated;
GRANT UPDATE (unread_count, last_read_at) ON public.conversation_participants TO authenticated;

CREATE POLICY participants_update_own ON public.conversation_participants
  FOR UPDATE
  USING (conversation_participants.user_id = auth.uid())
  WITH CHECK (conversation_participants.user_id = auth.uid());

CREATE POLICY messages_participant_read ON public.messages
  FOR SELECT USING (public.is_conversation_participant(messages.conversation_id));

CREATE POLICY messages_participant_send ON public.messages
  FOR INSERT WITH CHECK (
    messages.sender_id = auth.uid()
    AND public.is_conversation_participant(messages.conversation_id)
  );

-- Messages are immutable from the client except the read flag.
REVOKE UPDATE, DELETE ON public.messages FROM anon, authenticated;

-- Keep the conversation preview and unread counters in sync on every message,
-- without giving clients UPDATE rights on conversations.
CREATE OR REPLACE FUNCTION public.on_message_inserted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.conversations c
  SET last_message_preview = LEFT(COALESCE(NULLIF(trim(NEW.body), ''), 'Shared attachment'), 140),
      last_message_at = NEW.created_at
  WHERE c.id = NEW.conversation_id;

  UPDATE public.conversation_participants cp
  SET unread_count = cp.unread_count + 1
  WHERE cp.conversation_id = NEW.conversation_id AND cp.user_id <> NEW.sender_id;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.on_message_inserted() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_messages_after_insert ON public.messages;
CREATE TRIGGER trg_messages_after_insert
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.on_message_inserted();

-- Start (or reuse) a 1:1 chat with another player who allows direct messages.
CREATE OR REPLACE FUNCTION public.start_direct_conversation(p_other_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me UUID := auth.uid();
  v_conversation UUID;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;
  IF p_other_user_id IS NULL OR p_other_user_id = v_me THEN
    RAISE EXCEPTION 'Choose another player to message';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = p_other_user_id
      AND u.account_status = 'ACTIVE' AND u.deleted_at IS NULL
      AND COALESCE((u.privacy_settings ->> 'allowDirectMessages')::BOOLEAN, TRUE)
  ) THEN
    RAISE EXCEPTION 'This player is not accepting messages';
  END IF;

  SELECT c.id INTO v_conversation
  FROM public.conversations c
  WHERE c.kind = 'DIRECT'
    AND EXISTS (SELECT 1 FROM public.conversation_participants p WHERE p.conversation_id = c.id AND p.user_id = v_me)
    AND EXISTS (SELECT 1 FROM public.conversation_participants p WHERE p.conversation_id = c.id AND p.user_id = p_other_user_id)
  LIMIT 1;

  IF v_conversation IS NULL THEN
    INSERT INTO public.conversations (kind) VALUES ('DIRECT') RETURNING id INTO v_conversation;
    INSERT INTO public.conversation_participants (conversation_id, user_id)
    VALUES (v_conversation, v_me), (v_conversation, p_other_user_id);
  END IF;

  RETURN v_conversation;
END;
$$;

REVOKE ALL ON FUNCTION public.start_direct_conversation(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_direct_conversation(UUID) TO authenticated, service_role;

-- =========================================================
-- 3. USERS: ONLY SAFE COLUMNS ARE SELF-EDITABLE
-- =========================================================
-- The row policy "Users update own profile" allowed editing every column,
-- including account_status, email and deleted_at. Restrict at column level.

REVOKE UPDATE ON public.users FROM anon, authenticated;
GRANT UPDATE (
  full_name, phone, avatar_url, default_city,
  username, bio, location, favorite_sports, preferred_locations,
  notification_settings, privacy_settings
) ON public.users TO authenticated;

-- Admins change status/roles through the service role (admin API), not the
-- public API, so no admin exception is needed at column level.
DROP POLICY IF EXISTS "Users update own profile" ON public.users;
CREATE POLICY "Users update own profile" ON public.users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- user_roles: nobody changes roles from the browser except an admin (policy
-- already enforces this); make the intent explicit at grant level too.
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM anon;
