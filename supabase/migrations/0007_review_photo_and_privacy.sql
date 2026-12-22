-- Reviews can carry one photo and be posted without the player's name.
-- Safe to run more than once.
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT FALSE;
