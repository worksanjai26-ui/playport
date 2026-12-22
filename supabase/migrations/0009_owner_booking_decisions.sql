-- 0009: Let venue owners accept or decline bookings that wait for their approval.
--
-- Bookings can't be changed directly by signed-in users (0005 revokes UPDATE),
-- so this SECURITY DEFINER function does it after checking that the caller owns
-- the venue and that the booking is still waiting. Declining frees the slot and
-- records a full refund for the captured payment.

CREATE OR REPLACE FUNCTION public.owner_decide_booking(
  p_booking_id UUID,
  p_accept BOOLEAN,
  p_reason TEXT DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_booking RECORD;
  v_payment RECORD;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;

  SELECT b.* INTO v_booking
  FROM public.bookings b
  JOIN public.venues v ON v.id = b.venue_id
  JOIN public.owners o ON o.id = v.owner_id
  WHERE b.id = p_booking_id AND (o.user_id = v_user OR public.is_admin(v_user))
  FOR UPDATE OF b;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF v_booking.status <> 'PENDING_APPROVAL' THEN
    RAISE EXCEPTION 'This booking is already %', LOWER(v_booking.status);
  END IF;

  IF p_accept THEN
    UPDATE public.bookings SET status = 'CONFIRMED' WHERE id = p_booking_id;
    UPDATE public.venues SET total_bookings = total_bookings + 1 WHERE id = v_booking.venue_id;
    RETURN 'CONFIRMED';
  END IF;

  UPDATE public.booking_items SET lock_status = 'RELEASED' WHERE booking_id = p_booking_id;
  UPDATE public.bookings
    SET status = 'REJECTED',
        cancellation_reason = COALESCE(NULLIF(TRIM(p_reason), ''), 'Declined by the venue'),
        cancelled_at = NOW()
    WHERE id = p_booking_id;

  SELECT * INTO v_payment
  FROM public.payments
  WHERE booking_id = p_booking_id AND status = 'CAPTURED'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    INSERT INTO public.refunds (booking_id, payment_id, amount, reason, status)
    VALUES (p_booking_id, v_payment.id, v_payment.amount, 'Venue declined the booking', 'PENDING');
  END IF;

  RETURN 'REJECTED';
END;
$$;

REVOKE ALL ON FUNCTION public.owner_decide_booking(UUID, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owner_decide_booking(UUID, BOOLEAN, TEXT) TO authenticated, service_role;

-- Keep each venue's "from ₹X" price equal to its cheapest active price, so
-- owners never have to edit it (and can't, once a venue is approved).
CREATE OR REPLACE FUNCTION public.sync_venue_starting_price()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_venue UUID := COALESCE(NEW.venue_id, OLD.venue_id);
BEGIN
  UPDATE public.venues
    SET starting_price = COALESCE(
      (SELECT MIN(base_price) FROM public.pricing_rules WHERE venue_id = v_venue AND is_active),
      0
    )
    WHERE id = v_venue;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_venue_starting_price() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS pricing_rules_sync_starting_price ON public.pricing_rules;
CREATE TRIGGER pricing_rules_sync_starting_price
  AFTER INSERT OR UPDATE OR DELETE ON public.pricing_rules
  FOR EACH ROW EXECUTE FUNCTION public.sync_venue_starting_price();
