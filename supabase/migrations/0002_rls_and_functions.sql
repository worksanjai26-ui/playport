-- PlayPort Entertainment Discovery & Booking Platform
-- Migration 0002: Row Level Security, Auth Triggers & Transactional DB Functions

-- =========================================================
-- 1. ROLE CHECK HELPERS (SECURITY DEFINER)
-- =========================================================

CREATE OR REPLACE FUNCTION public.has_role(check_user_id UUID, check_role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.users u ON u.id = ur.user_id
    WHERE ur.user_id = check_user_id
      AND ur.role = check_role
      AND u.account_status = 'ACTIVE'
      AND u.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(check_user_id, 'ADMIN');
$$;

-- =========================================================
-- 2. AUTH SIGNUP TRIGGER (NEVER ALLOW PUBLIC ADMIN SIGNUP)
-- =========================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role TEXT;
  safe_role TEXT;
  v_full_name TEXT;
  v_phone TEXT;
  v_business_name TEXT;
BEGIN
  v_full_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1));
  v_phone := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'phone'), '');
  requested_role := UPPER(COALESCE(NEW.raw_user_meta_data ->> 'requested_role', 'CUSTOMER'));

  -- Strict allowlist: never allow public registration as ADMIN
  IF requested_role = 'OWNER' THEN
    safe_role := 'OWNER';
  ELSE
    safe_role := 'CUSTOMER';
  END IF;

  INSERT INTO public.users (id, full_name, email, phone)
  VALUES (NEW.id, v_full_name, NEW.email, v_phone)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, safe_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  IF safe_role = 'OWNER' THEN
    v_business_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'business_name'), ''), v_full_name || ' Entertainment');
    INSERT INTO public.owners (user_id, business_name, contact_number, business_email, verification_status)
    VALUES (NEW.id, v_business_name, COALESCE(v_phone, ''), NEW.email, 'DRAFT');
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================
-- 3. ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- =========================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue_amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operating_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slot_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cancellation_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- 4. RLS POLICIES
-- =========================================================

-- USERS
CREATE POLICY "Users read own profile or admin"
  ON public.users FOR SELECT
  USING (auth.uid() = id OR public.is_admin(auth.uid()));

CREATE POLICY "Users update own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = id OR public.is_admin(auth.uid()));

-- USER ROLES
CREATE POLICY "Users view own roles or admin"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Only admin manages roles"
  ON public.user_roles FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- OWNERS (Owners cannot self-approve!)
CREATE POLICY "Owners read own business or admin"
  ON public.owners FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin(auth.uid()));

CREATE POLICY "Authenticated owners insert own business as DRAFT/SUBMITTED"
  ON public.owners FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND public.has_role(auth.uid(), 'OWNER')
    AND verification_status IN ('DRAFT', 'SUBMITTED')
  );

CREATE POLICY "Owners update own non-approval fields or admin updates all"
  ON public.owners FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin(auth.uid()))
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (
      user_id = auth.uid()
      AND verification_status IN ('DRAFT', 'SUBMITTED')
    )
  );

-- ADMIN PROFILES
CREATE POLICY "Admin profiles restricted to admins"
  ON public.admin_profiles FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- CATEGORIES & AMENITIES
CREATE POLICY "Public reads active categories"
  ON public.categories FOR SELECT
  USING (is_active = TRUE OR public.is_admin(auth.uid()));

CREATE POLICY "Admins manage categories"
  ON public.categories FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Public reads amenities"
  ON public.amenities FOR SELECT
  USING (TRUE);

CREATE POLICY "Admins manage amenities"
  ON public.amenities FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- VENUES (Public sees only APPROVED + active; Owners see own; Admins see all)
CREATE POLICY "Public reads approved active venues"
  ON public.venues FOR SELECT
  USING (
    (approval_status = 'APPROVED' AND is_active = TRUE AND deleted_at IS NULL)
    OR EXISTS (SELECT 1 FROM public.owners o WHERE o.id = owner_id AND o.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Owners create venues in draft or submitted state"
  ON public.venues FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.owners o WHERE o.id = owner_id AND o.user_id = auth.uid())
    AND approval_status IN ('DRAFT', 'SUBMITTED')
  );

CREATE POLICY "Owners update own venues without self-approving"
  ON public.venues FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM public.owners o WHERE o.id = owner_id AND o.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (
      EXISTS (SELECT 1 FROM public.owners o WHERE o.id = owner_id AND o.user_id = auth.uid())
      AND approval_status IN ('DRAFT', 'SUBMITTED')
    )
  );

-- VENUE IMAGES / AMENITIES / RESOURCES / PRICING / HOURS / BLOCKS
CREATE POLICY "Public reads images of visible venues"
  ON public.venue_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.venues v
      LEFT JOIN public.owners o ON o.id = v.owner_id
      WHERE v.id = venue_id
        AND ((v.approval_status = 'APPROVED' AND v.is_active = TRUE) OR o.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

CREATE POLICY "Owners manage own venue images"
  ON public.venue_images FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.venues v JOIN public.owners o ON o.id = v.owner_id WHERE v.id = venue_id AND o.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Public reads venue amenities"
  ON public.venue_amenities FOR SELECT USING (TRUE);

CREATE POLICY "Owners manage own venue amenities"
  ON public.venue_amenities FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.venues v JOIN public.owners o ON o.id = v.owner_id WHERE v.id = venue_id AND o.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Public reads resources of visible venues"
  ON public.venue_resources FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.venues v
      LEFT JOIN public.owners o ON o.id = v.owner_id
      WHERE v.id = venue_id
        AND ((v.approval_status = 'APPROVED' AND v.is_active = TRUE) OR o.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

CREATE POLICY "Owners manage own venue resources"
  ON public.venue_resources FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.venues v JOIN public.owners o ON o.id = v.owner_id WHERE v.id = venue_id AND o.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Private venue documents accessible only to owner and admin"
  ON public.venue_documents FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.owners o WHERE o.id = owner_id AND o.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Public reads pricing rules of visible venues"
  ON public.pricing_rules FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.venues v
      LEFT JOIN public.owners o ON o.id = v.owner_id
      WHERE v.id = venue_id
        AND ((v.approval_status = 'APPROVED' AND v.is_active = TRUE) OR o.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

CREATE POLICY "Owners manage own pricing rules"
  ON public.pricing_rules FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.venues v JOIN public.owners o ON o.id = v.owner_id WHERE v.id = venue_id AND o.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Public reads operating hours"
  ON public.operating_hours FOR SELECT USING (TRUE);

CREATE POLICY "Owners manage own operating hours"
  ON public.operating_hours FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.venues v JOIN public.owners o ON o.id = v.owner_id WHERE v.id = venue_id AND o.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Public reads availability blocks for slot checks"
  ON public.availability_blocks FOR SELECT USING (TRUE);

CREATE POLICY "Owners manage own availability blocks"
  ON public.availability_blocks FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.venues v JOIN public.owners o ON o.id = v.owner_id WHERE v.id = venue_id AND o.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Customers see own slot reservations"
  ON public.slot_reservations FOR SELECT
  USING (customer_id = auth.uid() OR public.is_admin(auth.uid()));

-- COMMISSION & POLICIES
CREATE POLICY "Public reads active cancellation policies"
  ON public.cancellation_policies FOR SELECT USING (TRUE);

CREATE POLICY "Admins manage commission settings"
  ON public.commission_settings FOR ALL
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Authenticated reads active commission settings"
  ON public.commission_settings FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- BOOKINGS, ITEMS, PAYMENTS, REFUNDS
CREATE POLICY "Customers, venue owners, and admins read relevant bookings"
  ON public.bookings FOR SELECT
  USING (
    customer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.venues v JOIN public.owners o ON o.id = v.owner_id WHERE v.id = venue_id AND o.user_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Booking items inherit booking visibility"
  ON public.booking_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      LEFT JOIN public.venues v ON v.id = b.venue_id
      LEFT JOIN public.owners o ON o.id = v.owner_id
      WHERE b.id = booking_id
        AND (b.customer_id = auth.uid() OR o.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

CREATE POLICY "Payments visible to customer, venue owner, and admin"
  ON public.payments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      LEFT JOIN public.venues v ON v.id = b.venue_id
      LEFT JOIN public.owners o ON o.id = v.owner_id
      WHERE b.id = booking_id
        AND (b.customer_id = auth.uid() OR o.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

CREATE POLICY "Refunds visible to customer, venue owner, and admin"
  ON public.refunds FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      LEFT JOIN public.venues v ON v.id = b.venue_id
      LEFT JOIN public.owners o ON o.id = v.owner_id
      WHERE b.id = booking_id
        AND (b.customer_id = auth.uid() OR o.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

-- REVIEWS, FAVORITES, NOTIFICATIONS
CREATE POLICY "Public reads reviews"
  ON public.reviews FOR SELECT USING (TRUE);

CREATE POLICY "Customers create reviews for completed bookings"
  ON public.reviews FOR INSERT
  WITH CHECK (
    customer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id AND b.customer_id = auth.uid() AND b.status = 'COMPLETED'
    )
  );

CREATE POLICY "Customers manage own favorites"
  ON public.favorites FOR ALL
  USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "Users read and mark own notifications"
  ON public.notifications FOR ALL
  USING (user_id = auth.uid() OR public.is_admin(auth.uid()))
  WITH CHECK (user_id = auth.uid() OR public.is_admin(auth.uid()));

-- ADMIN & SUPPORT
CREATE POLICY "Only admins read audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Public reads platform settings"
  ON public.platform_settings FOR SELECT USING (TRUE);

CREATE POLICY "Admins manage platform settings"
  ON public.platform_settings FOR ALL
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Users manage own support tickets or admin"
  ON public.support_tickets FOR ALL
  USING (user_id = auth.uid() OR public.is_admin(auth.uid()))
  WITH CHECK (user_id = auth.uid() OR public.is_admin(auth.uid()));

-- =========================================================
-- 5. POSTGIS LOCATION SEARCH RPC
-- =========================================================

CREATE OR REPLACE FUNCTION public.search_nearby_venues(
  p_lat DOUBLE PRECISION DEFAULT NULL,
  p_lng DOUBLE PRECISION DEFAULT NULL,
  p_radius_km DOUBLE PRECISION DEFAULT 25,
  p_city TEXT DEFAULT NULL,
  p_locality TEXT DEFAULT NULL,
  p_category_slug TEXT DEFAULT NULL,
  p_search TEXT DEFAULT NULL,
  p_max_price NUMERIC DEFAULT NULL,
  p_min_rating NUMERIC DEFAULT NULL,
  p_sort_by TEXT DEFAULT 'popular'
)
RETURNS TABLE (
  id UUID,
  slug TEXT,
  name TEXT,
  description TEXT,
  category_id UUID,
  category_slug TEXT,
  category_name TEXT,
  address_line TEXT,
  city TEXT,
  locality TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  starting_price NUMERIC,
  average_rating NUMERIC,
  review_count INTEGER,
  total_bookings INTEGER,
  booking_mode TEXT,
  is_sample BOOLEAN,
  is_featured BOOLEAN,
  distance_km DOUBLE PRECISION,
  primary_image_url TEXT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH user_point AS (
    SELECT CASE
      WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL
        THEN ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
      ELSE NULL
    END AS pt
  )
  SELECT
    v.id,
    v.slug,
    v.name,
    v.description,
    v.category_id,
    c.slug AS category_slug,
    c.name AS category_name,
    v.address_line,
    v.city,
    v.locality,
    v.latitude,
    v.longitude,
    v.starting_price,
    v.average_rating,
    v.review_count,
    v.total_bookings,
    v.booking_mode,
    v.is_sample,
    v.is_featured,
    CASE
      WHEN up.pt IS NOT NULL THEN ROUND((ST_Distance(v.location, up.pt) / 1000.0)::numeric, 2)::double precision
      ELSE NULL
    END AS distance_km,
    (
      SELECT vi.public_url
      FROM public.venue_images vi
      WHERE vi.venue_id = v.id
      ORDER BY vi.is_primary DESC, vi.display_order ASC
      LIMIT 1
    ) AS primary_image_url
  FROM public.venues v
  JOIN public.categories c ON c.id = v.category_id
  CROSS JOIN user_point up
  WHERE v.approval_status = 'APPROVED'
    AND v.is_active = TRUE
    AND v.deleted_at IS NULL
    AND c.is_active = TRUE
    AND (p_city IS NULL OR LOWER(v.city) = LOWER(p_city))
    AND (p_locality IS NULL OR v.locality ILIKE '%' || p_locality || '%')
    AND (p_category_slug IS NULL OR c.slug = p_category_slug)
    AND (p_search IS NULL OR v.name ILIKE '%' || p_search || '%' OR v.locality ILIKE '%' || p_search || '%')
    AND (p_max_price IS NULL OR v.starting_price <= p_max_price)
    AND (p_min_rating IS NULL OR v.average_rating >= p_min_rating)
    AND (
      up.pt IS NULL
      OR p_radius_km IS NULL
      OR ST_DWithin(v.location, up.pt, p_radius_km * 1000.0)
    )
  ORDER BY
    CASE WHEN p_sort_by = 'nearest' AND up.pt IS NOT NULL THEN ST_Distance(v.location, up.pt) END ASC NULLS LAST,
    CASE WHEN p_sort_by = 'price_asc' THEN v.starting_price END ASC NULLS LAST,
    CASE WHEN p_sort_by = 'rating_desc' THEN v.average_rating END DESC NULLS LAST,
    CASE WHEN p_sort_by = 'recent' THEN EXTRACT(EPOCH FROM v.created_at) END DESC NULLS LAST,
    v.total_bookings DESC,
    v.created_at DESC;
$$;

-- =========================================================
-- 6. TRANSACTIONAL BOOKING ENGINE & DOUBLE-BOOKING GUARD
-- =========================================================

CREATE OR REPLACE FUNCTION public.release_expired_booking_holds()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_released_count INTEGER := 0;
BEGIN
  UPDATE public.booking_items bi
  SET lock_status = 'RELEASED'
  FROM public.bookings b
  WHERE bi.booking_id = b.id
    AND b.status = 'PENDING_PAYMENT'
    AND b.hold_expires_at IS NOT NULL
    AND b.hold_expires_at < NOW()
    AND bi.lock_status = 'ACTIVE';

  UPDATE public.bookings
  SET status = 'EXPIRED'
  WHERE status = 'PENDING_PAYMENT'
    AND hold_expires_at IS NOT NULL
    AND hold_expires_at < NOW();

  GET DIAGNOSTICS v_released_count = ROW_COUNT;
  RETURN v_released_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_booking_with_hold(
  p_customer_id UUID,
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
DECLARE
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
  -- 1. Idempotency check
  SELECT b.id, b.booking_reference, b.status, b.base_amount, b.fees_amount, b.total_amount, b.hold_expires_at
  INTO v_existing
  FROM public.bookings b
  WHERE b.idempotency_key = p_idempotency_key;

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
    v_base_amount := ROUND(v_unit_price * GREATEST(p_participant_count, 1), 2);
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
    v_ref, p_customer_id, p_venue_id, 'PENDING_PAYMENT', GREATEST(p_participant_count, 1),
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
    CASE WHEN v_rule.pricing_model = 'PER_PERSON' THEN GREATEST(p_participant_count, 1) ELSE 1 END,
    v_base_amount, 'ACTIVE'
  );

  RETURN QUERY SELECT v_booking_id, v_ref, 'PENDING_PAYMENT'::TEXT, v_base_amount, v_fees_amount, v_total_amount, v_expires;
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_test_booking_payment(
  p_booking_id UUID,
  p_customer_id UUID,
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
DECLARE
  v_booking RECORD;
  v_venue RECORD;
  v_next_status TEXT;
BEGIN
  SELECT * INTO v_booking
  FROM public.bookings b
  WHERE b.id = p_booking_id AND b.customer_id = p_customer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF v_booking.status <> 'PENDING_PAYMENT' THEN
    RAISE EXCEPTION 'Booking is in status % and cannot be paid', v_booking.status;
  END IF;

  IF v_booking.hold_expires_at IS NOT NULL AND v_booking.hold_expires_at < NOW() THEN
    UPDATE public.booking_items SET lock_status = 'RELEASED' WHERE booking_id = p_booking_id;
    UPDATE public.bookings SET status = 'EXPIRED' WHERE id = p_booking_id;
    RAISE EXCEPTION 'Booking hold expired; slot has been released';
  END IF;

  SELECT * INTO v_venue FROM public.venues WHERE id = v_booking.venue_id;

  IF NOT p_simulate_success THEN
    INSERT INTO public.payments (booking_id, provider, is_test_transaction, amount, status, raw_payload)
    VALUES (p_booking_id, 'SIMULATED_GATEWAY', TRUE, v_booking.total_amount, 'FAILED', '{"mode":"test_failure"}'::jsonb);

    UPDATE public.booking_items SET lock_status = 'RELEASED' WHERE booking_id = p_booking_id;
    UPDATE public.bookings SET status = 'CANCELLED', cancellation_reason = 'Simulated test payment failed' WHERE id = p_booking_id;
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

  UPDATE public.bookings
  SET status = v_next_status, hold_expires_at = NULL
  WHERE id = p_booking_id;

  IF v_next_status = 'CONFIRMED' THEN
    UPDATE public.venues SET total_bookings = total_bookings + 1 WHERE id = v_booking.venue_id;
  END IF;

  RETURN QUERY SELECT p_booking_id, v_next_status, 'CAPTURED'::TEXT;
END;
$$;
