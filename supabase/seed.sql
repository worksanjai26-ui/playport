-- PlayPort Chennai Initial Seed Data
-- Run after applying migrations 0001 and 0002

-- 1. Entertainment Categories (Database-driven)
INSERT INTO public.categories (slug, name, description, icon_name, display_order, is_active) VALUES
  ('turf', 'Turf', 'FIFA-grade football turfs, box cricket arenas & floodlit 5s/7s pitches.', 'Trophy', 1, TRUE),
  ('gym', 'Gym & Fitness', 'Strength labs, CrossFit boxes, functional training & flexible day passes.', 'Dumbbell', 2, TRUE),
  ('swimming', 'Swimming', 'Olympic-length & indoor temperature-controlled pools with lifeguards.', 'Waves', 3, TRUE),
  ('gaming', 'Gaming', 'High-FPS esports arenas, PS5 lounges, sim racing rigs & VR pods.', 'Gamepad2', 4, TRUE),
  ('badminton', 'Badminton', 'BWF-standard wooden & synthetic indoor courts with pro lighting.', 'Feather', 5, TRUE),
  ('bowling', 'Bowling', 'UV-lit multi-lane bowling alleys with arcade & lounge zones.', 'Target', 6, TRUE),
  ('tennis', 'Tennis', 'Synthetic hard & clay floodlit tennis courts with coaching options.', 'CircleDot', 7, TRUE),
  ('other', 'Other Entertainment', 'Laser tag, go-karting, pickleball, trampolines & adventure parks.', 'Sparkles', 8, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 2. Standard Amenities
INSERT INTO public.amenities (slug, name, icon_name) VALUES
  ('floodlights', 'LED Floodlights', 'Sun'),
  ('parking', 'Free Parking', 'Car'),
  ('changing-room', 'Changing Rooms & Showers', 'ShowerHead'),
  ('drinking-water', 'RO Drinking Water', 'Droplets'),
  ('first-aid', 'First Aid Kit', 'Cross'),
  ('equipment-rental', 'Equipment Rental', 'Package'),
  ('wifi', 'High-Speed Wi-Fi', 'Wifi'),
  ('cafe', 'Refreshments Cafe', 'Coffee'),
  ('air-conditioned', 'Air Conditioned', 'Wind'),
  ('lockers', 'Secure Lockers', 'Lock')
ON CONFLICT (slug) DO NOTHING;

-- 3. Default Commission & Fee Settings
INSERT INTO public.commission_settings (
  category_id, platform_commission_percent, convenience_fee_flat, gst_percent, is_default, is_active
)
SELECT NULL, 10.00, 25.00, 18.00, TRUE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM public.commission_settings WHERE is_default = TRUE);

-- 4. Default Cancellation Policy
INSERT INTO public.cancellation_policies (
  venue_id, name, free_cancel_hours_before, partial_refund_percent, no_refund_hours_before, description, is_default
)
SELECT NULL, 'PlayPort Standard Policy', 12, 50.00, 2,
  '100% refund if cancelled 12+ hours before slot start. 50% refund between 2–12 hours. No refund within 2 hours of slot start.',
  TRUE
WHERE NOT EXISTS (SELECT 1 FROM public.cancellation_policies WHERE is_default = TRUE);

-- 5. Platform Settings
INSERT INTO public.platform_settings (key, value, description) VALUES
  ('default_city', '"Chennai"'::jsonb, 'Initial launch city'),
  ('display_timezone', '"Asia/Kolkata"'::jsonb, 'Default display timezone'),
  ('booking_hold_minutes', '10'::jsonb, 'Slot reservation hold duration in minutes'),
  ('simulated_payments_enabled', 'true'::jsonb, 'Prototype simulated test payment mode')
ON CONFLICT (key) DO NOTHING;
