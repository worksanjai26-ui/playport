-- Takes the PlayPort starter arenas off the site. Bookings already made in them are kept.
UPDATE public.venues SET is_active = FALSE
WHERE owner_id = '44444444-4444-4444-8444-444444444401';
