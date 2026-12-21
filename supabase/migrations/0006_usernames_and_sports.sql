-- 0006: every player chooses a unique @username and their sports at sign-up.
--
-- * Usernames are unique regardless of letter case.
-- * The sign-up trigger copies the chosen username and sports from the
--   sign-up form (auth metadata) into public.users.
-- * is_username_available() lets the sign-up form check a name live without
--   exposing anyone's account row.

-- Lowercase any existing usernames, then enforce case-insensitive uniqueness.
UPDATE public.users SET username = lower(username) WHERE username IS NOT NULL AND username <> lower(username);
DROP INDEX IF EXISTS public.idx_users_username_lower;
CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_key ON public.users (lower(username));

-- Same rules as src/lib/username.ts.
CREATE OR REPLACE FUNCTION public.username_is_valid(p_username TEXT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT p_username IS NOT NULL
    AND p_username ~ '^[a-z0-9._]{3,20}$'
    AND p_username !~ '^[._]'
    AND p_username !~ '[._]$'
    AND position('..' IN p_username) = 0;
$$;

CREATE OR REPLACE FUNCTION public.is_username_available(p_username TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.username_is_valid(lower(trim(p_username)))
    AND NOT EXISTS (
      SELECT 1 FROM public.users WHERE lower(username) = lower(trim(p_username))
    );
$$;

REVOKE ALL ON FUNCTION public.is_username_available(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_username_available(TEXT) TO anon, authenticated;

-- Sign-up trigger: same as 0002, plus username and sports from the form.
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
  v_username TEXT;
  v_sports TEXT[];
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

  v_username := lower(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'username'), ''));
  IF NOT public.username_is_valid(v_username)
     OR EXISTS (SELECT 1 FROM public.users WHERE lower(username) = v_username) THEN
    v_username := NULL; -- the app checks first; never block sign-up on a race
  END IF;

  IF jsonb_typeof(NEW.raw_user_meta_data -> 'favorite_sports') = 'array' THEN
    SELECT COALESCE(array_agg(left(trim(s), 40)), ARRAY[]::TEXT[])
      INTO v_sports
      FROM (
        SELECT jsonb_array_elements_text(NEW.raw_user_meta_data -> 'favorite_sports') AS s
        LIMIT 12
      ) picked
      WHERE trim(s) <> '';
  END IF;

  INSERT INTO public.users (id, full_name, email, phone, username, favorite_sports)
  VALUES (NEW.id, v_full_name, NEW.email, v_phone, v_username, COALESCE(v_sports, ARRAY[]::TEXT[]))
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
