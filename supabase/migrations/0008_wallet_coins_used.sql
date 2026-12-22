-- PlayPort Coins spent on a booking (1 coin = ₹1). The wallet balance is
-- worked out from bookings: coins earned on completed games minus coins used
-- on bookings that are held, confirmed or completed. A hold that expires or a
-- cancelled booking gives its coins back automatically.
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS coins_used INTEGER NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bookings_coins_used_nonnegative') THEN
    ALTER TABLE public.bookings
      ADD CONSTRAINT bookings_coins_used_nonnegative CHECK (coins_used >= 0);
  END IF;
END $$;
