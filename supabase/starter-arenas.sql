-- PlayPort starter arenas: puts the 20 arenas shown on the site into the database, so they can be booked.
-- Run once in the Supabase SQL editor, after all the migrations and seed.sql. Running it again changes nothing.
--
-- They belong to a "PlayPort Arenas" owner that nobody can sign in to (it has no password and no real email).
-- All of them confirm straight away, because that owner can't approve requests.
-- To remove them before launch, use remove-starter-arenas.sql.

BEGIN;

INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change, email_change_token_new, created_at, updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-444444444400', 'authenticated', 'authenticated',
  'starter-arenas@playport.invalid', '', '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"PlayPort Arenas","requested_role":"OWNER","business_name":"PlayPort Arenas"}'::jsonb,
  '', '', '', '', NOW(), NOW()
) ON CONFLICT (id) DO NOTHING;

-- Signing up made an owner record of its own; use that one, with a fixed id, and approve it.
UPDATE public.owners SET id = '44444444-4444-4444-8444-444444444401', verification_status = 'APPROVED', verified_at = NOW()
WHERE user_id = '44444444-4444-4444-8444-444444444400' AND NOT EXISTS (SELECT 1 FROM public.owners WHERE id = '44444444-4444-4444-8444-444444444401');

INSERT INTO public.venues (
  id, owner_id, category_id, slug, name, description, address_line, city, locality, latitude, longitude,
  contact_phone, contact_email, show_contact_publicly, booking_mode, approval_status, is_active, is_sample, is_featured,
  starting_price, average_rating, review_count, total_bookings
)
SELECT v.id::uuid, '44444444-4444-4444-8444-444444444401'::uuid, c.id, v.slug, v.name, v.description, v.address_line, 'Chennai', v.locality,
  v.latitude, v.longitude, NULL, NULL, FALSE, 'INSTANT', 'APPROVED', TRUE, TRUE, v.is_featured = 1,
  v.starting_price, v.average_rating, v.review_count, v.total_bookings
FROM (VALUES
  ('11111111-1111-4111-8111-111111111101', 'turf', 'marina-kickoff-turf-velachery', 'Marina Kickoff Turf Arena', 'FIFA-certified 60mm shock-pad football turf and box cricket pitches right off Velachery Bypass Road with stadium-grade LED floodlights and dugout seating.', '42, 100 Feet Bypass Road, Velachery, Chennai 600042', 'Velachery', 12.9756, 80.2212, 1, 1200, 4.8, 148, 612),
  ('11111111-1111-4111-8111-111111111102', 'badminton', 'anna-nagar-shuttle-pavilion', 'Anna Nagar Shuttle Pavilion', '6 BWF-approved Yonex synthetic courts over sprung teakwood subflooring, anti-glare overhead lighting, and pro stringing desk in Anna Nagar East.', '18, 2nd Avenue, Anna Nagar East, Chennai 600102', 'Anna Nagar', 13.085, 80.2101, 1, 450, 4.9, 214, 940),
  ('11111111-1111-4111-8111-111111111103', 'gaming', 'omr-respawn-esports-lounge', 'OMR Respawn Esports & PS5 Lounge', 'RTX 4080 240Hz tournament PC bays, private PS5 4K OLED rooms, and force-feedback F1 sim racing rigs along Thoraipakkam OMR.', 'Plot 9, Rajiv Gandhi Salai (OMR), Thoraipakkam, Chennai 600097', 'OMR', 12.9369, 80.2367, 1, 220, 4.7, 96, 485),
  ('11111111-1111-4111-8111-111111111104', 'gym', 'tnagar-ironworks-fitness-club', 'T. Nagar IronWorks Strength Club', 'Competition-grade Olympic lifting platforms, turf sled lane, sauna recovery & zero-commitment day/weekly passes in the heart of T. Nagar.', '25, North Usman Road, T. Nagar, Chennai 600017', 'T. Nagar', 13.0418, 80.2341, 0, 299, 4.6, 83, 370),
  ('11111111-1111-4111-8111-111111111105', 'swimming', 'adyar-bluewave-aquatics', 'Adyar BlueWave Aquatics Centre', 'Ozone-filtered 25m semi-Olympic indoor swimming pool with certified lifeguards, lane swimming sessions & heated shower suites in Adyar.', '14, Sardar Patel Road, Adyar, Chennai 600020', 'Adyar', 13.0012, 80.2565, 1, 350, 4.8, 112, 530),
  ('11111111-1111-4111-8111-111111111106', 'bowling', 'nungambakkam-strike-alley', 'Nungambakkam Strike Bowling Alley', '8 cosmic UV bowling lanes, computerized scoring, shoe rental included & lounge cafe off Khader Nawaz Khan Road.', '88, Nungambakkam High Road, Chennai 600034', 'Nungambakkam', 13.0569, 80.2425, 0, 380, 4.5, 74, 410),
  ('11111111-1111-4111-8111-111111111107', 'turf', 'tambaram-skyline-turf-park', 'Tambaram Skyline Rooftop Turf', 'Breezy rooftop 6v6 football and box cricket arena near Tambaram Sanatorium station with digital scoreboard & refreshments.', '102, GST Road, Tambaram, Chennai 600045', 'Tambaram', 12.9249, 80.1, 0, 900, 4.6, 52, 220),
  ('11111111-1111-4111-8111-111111111108', 'tennis', 'guindy-ace-tennis-academy', 'Guindy Ace Hard-Court Tennis Club', 'ITF-standard cushioned acrylic tennis courts surrounded by greenery near Guindy Race Course, open for early morning and floodlit night play.', '7, Mount Road, Guindy, Chennai 600032', 'Guindy', 13.0067, 80.2206, 0, 600, 4.7, 61, 195),
  ('11111111-1111-4111-8111-111111111109', 'turf', 'chepauk-box-cricket-arena', 'Chepauk Box Cricket Arena', 'Netted box cricket pitch near the stadium, with a bowling machine and floodlights till midnight.', '12, Wallajah Road, Triplicane, Chennai 600005', 'Triplicane', 13.0628, 80.2793, 0, 1100, 4.6, 92, 368),
  ('11111111-1111-4111-8111-111111111110', 'turf', 'porur-cricket-dome', 'Porur Cricket Dome', 'Covered cricket dome, so rain never cancels your game.', '88, Mount Poonamallee Road, Porur, Chennai 600116', 'Porur', 13.0382, 80.1565, 0, 950, 4.4, 57, 228),
  ('11111111-1111-4111-8111-111111111111', 'turf', 'sholinganallur-5s-football-turf', 'Sholinganallur 5s Football Turf', '5-a-side turf right on OMR, popular for after-work games.', '4, OMR Service Road, Sholinganallur, Chennai 600119', 'Sholinganallur', 12.901, 80.2279, 0, 900, 4.5, 76, 304),
  ('11111111-1111-4111-8111-111111111112', 'badminton', 'mylapore-smash-badminton-centre', 'Mylapore Smash Badminton Centre', 'Four air-conditioned wooden courts with non-glare lighting.', '21, Luz Church Road, Mylapore, Chennai 600004', 'Mylapore', 13.0339, 80.2619, 0, 450, 4.7, 133, 532),
  ('11111111-1111-4111-8111-111111111113', 'badminton', 'kilpauk-shuttle-hub', 'Kilpauk Shuttle Hub', 'Synthetic mat courts with coaching batches every morning.', '7, Poonamallee High Road, Kilpauk, Chennai 600010', 'Kilpauk', 13.0827, 80.2415, 0, 400, 4.3, 48, 192),
  ('11111111-1111-4111-8111-111111111114', 'swimming', 'besant-nagar-lap-pool', 'Besant Nagar Lap Pool', 'Indoor 25m lap pool with lane booking and lifeguards on every session.', '3, 2nd Avenue, Besant Nagar, Chennai 600090', 'Besant Nagar', 13.0002, 80.2668, 0, 250, 4.6, 110, 440),
  ('11111111-1111-4111-8111-111111111115', 'gym', 'perungudi-powerhouse-gym', 'Perungudi PowerHouse Gym', 'Day passes for a full strength and cardio floor, no membership needed.', '55, Rajiv Gandhi Salai, Perungudi, Chennai 600096', 'Perungudi', 12.9654, 80.2461, 0, 300, 4.5, 88, 352),
  ('11111111-1111-4111-8111-111111111116', 'tennis', 'nungambakkam-clay-court-tennis', 'Nungambakkam Clay Court Tennis', 'Two clay courts kept wet and rolled daily, with a ball machine to hire.', '9, Haddows Road, Nungambakkam, Chennai 600006', 'Nungambakkam', 13.0569, 80.2425, 0, 700, 4.8, 64, 256),
  ('11111111-1111-4111-8111-111111111117', 'bowling', 'velachery-phoenix-bowl', 'Velachery Phoenix Bowl', 'Eight lanes inside the mall, with glow bowling on Friday nights.', '142, Velachery Main Road, Velachery, Chennai 600042', 'Velachery', 12.9915, 80.2178, 0, 350, 4.4, 201, 804),
  ('11111111-1111-4111-8111-111111111118', 'gaming', 'anna-nagar-level-up-gaming', 'Anna Nagar Level Up Gaming', 'High-refresh PC bays and PS5 couches, bookable by the hour.', '18, 2nd Avenue, Anna Nagar, Chennai 600040', 'Anna Nagar', 13.085, 80.2101, 0, 200, 4.6, 154, 616),
  ('11111111-1111-4111-8111-111111111119', 'other', 'adyar-hoops-basketball-court', 'Adyar Hoops Basketball Court', 'Indoor full-size court with a sprung wooden floor.', '6, Gandhi Nagar 1st Main Road, Adyar, Chennai 600020', 'Adyar', 13.0063, 80.2574, 0, 600, 4.5, 39, 156),
  ('11111111-1111-4111-8111-111111111120', 'other', 'tnagar-spin-table-tennis-club', 'T. Nagar Spin Table Tennis Club', 'Six tournament tables in an air-conditioned hall.', '31, Usman Road, T. Nagar, Chennai 600017', 'T. Nagar', 13.0418, 80.2341, 0, 200, 4.4, 51, 204)
) AS v (id, category_slug, slug, name, description, address_line, locality, latitude, longitude, is_featured, starting_price, average_rating, review_count, total_bookings)
JOIN public.categories c ON c.slug = v.category_slug
ON CONFLICT DO NOTHING;

INSERT INTO public.venue_resources (id, venue_id, name, resource_type, description, capacity, slot_duration_minutes, buffer_minutes)
VALUES
  ('22222222-2222-4222-8222-222222222101', '11111111-1111-4111-8111-111111111101', 'Turf 1 (7v7 Pro Pitch)', 'Football Turf', 'Full-size 7-a-side FIFA quality pro turf', 14, 60, 0),
  ('22222222-2222-4222-8222-222222222102', '11111111-1111-4111-8111-111111111101', 'Cricket Net 1 (Box Cricket)', 'Box Cricket', 'High-net enclosure with bowling machine option', 16, 60, 0),
  ('22222222-2222-4222-8222-222222222103', '11111111-1111-4111-8111-111111111102', 'Court 1 (Wooden + Synthetic)', 'Badminton Court', 'BWF tournament specification court', 4, 60, 0),
  ('22222222-2222-4222-8222-222222222104', '11111111-1111-4111-8111-111111111102', 'Court 2 (Wooden + Synthetic)', 'Badminton Court', 'BWF tournament specification court', 4, 60, 0),
  ('22222222-2222-4222-8222-222222222105', '11111111-1111-4111-8111-111111111103', 'PS5 Private Couch Pod A', 'Console Pod', '4K 120Hz OLED + 4 DualSense controllers', 4, 60, 10),
  ('22222222-2222-4222-8222-222222222106', '11111111-1111-4111-8111-111111111103', 'Esports Pro PC Rig #1', 'PC Station', 'RTX 4080 + 240Hz IPS monitor', 1, 60, 0),
  ('22222222-2222-4222-8222-222222222107', '11111111-1111-4111-8111-111111111104', 'Open Gym Floor Access', 'Fitness Floor', 'Full strength, cardio & functional turf access', 30, 90, 0),
  ('22222222-2222-4222-8222-222222222108', '11111111-1111-4111-8111-111111111105', '25m Main Pool Session', 'Swimming Pool', 'Per-person 60-minute lap & leisure session', 20, 60, 15),
  ('22222222-2222-4222-8222-222222222109', '11111111-1111-4111-8111-111111111106', 'Lane 1 (Cosmic UV)', 'Bowling Lane', 'Up to 6 bowlers per lane', 6, 60, 0),
  ('22222222-2222-4222-8222-222222222110', '11111111-1111-4111-8111-111111111107', 'Skyline Pitch A', 'Football Turf', '6v6 cushioned rooftop turf', 12, 60, 0),
  ('22222222-2222-4222-8222-222222222111', '11111111-1111-4111-8111-111111111108', 'Centre Acrylic Court', 'Tennis Court', 'Cushioned DecoTurf hard court', 4, 60, 0),
  ('22222222-2222-4222-8222-222222222209', '11111111-1111-4111-8111-111111111109', 'Box Cricket Pitch', 'Box Cricket', 'Box Cricket', 16, 60, 0),
  ('22222222-2222-4222-8222-222222222210', '11111111-1111-4111-8111-111111111110', 'Dome Pitch', 'Box Cricket', 'Box Cricket', 16, 60, 0),
  ('22222222-2222-4222-8222-222222222211', '11111111-1111-4111-8111-111111111111', '5-a-side Pitch', 'Football Turf', 'Football Turf', 10, 60, 0),
  ('22222222-2222-4222-8222-222222222212', '11111111-1111-4111-8111-111111111112', 'Court 1 (Wooden)', 'Badminton Court', 'Badminton Court', 4, 60, 0),
  ('22222222-2222-4222-8222-222222222213', '11111111-1111-4111-8111-111111111113', 'Court A', 'Badminton Court', 'Badminton Court', 4, 60, 0),
  ('22222222-2222-4222-8222-222222222214', '11111111-1111-4111-8111-111111111114', '25m Lap Lanes', 'Swimming Pool', 'Swimming Pool', 24, 60, 0),
  ('22222222-2222-4222-8222-222222222215', '11111111-1111-4111-8111-111111111115', 'Main Floor', 'Gym Floor', 'Gym Floor', 40, 60, 0),
  ('22222222-2222-4222-8222-222222222216', '11111111-1111-4111-8111-111111111116', 'Clay Court 1', 'Tennis Court', 'Tennis Court', 4, 60, 0),
  ('22222222-2222-4222-8222-222222222217', '11111111-1111-4111-8111-111111111117', 'Lane 1', 'Bowling Lane', 'Bowling Lane', 6, 60, 0),
  ('22222222-2222-4222-8222-222222222218', '11111111-1111-4111-8111-111111111118', 'PC Bay 1', 'Gaming PC', 'Gaming PC', 1, 60, 0),
  ('22222222-2222-4222-8222-222222222219', '11111111-1111-4111-8111-111111111119', 'Full Court', 'Basketball Court', 'Basketball Court', 10, 60, 0),
  ('22222222-2222-4222-8222-222222222220', '11111111-1111-4111-8111-111111111120', 'Table 1', 'Table Tennis', 'Table Tennis', 4, 60, 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.pricing_rules (
  id, venue_id, resource_id, name, pricing_model, base_price, peak_hour_price, off_peak_price, weekend_price,
  peak_start_time, peak_end_time, min_duration_minutes, max_duration_minutes
)
SELECT p.id::uuid, p.venue_id::uuid, p.resource_id::uuid, p.name, p.pricing_model, p.base_price, p.peak_hour_price::numeric,
  p.off_peak_price::numeric, p.weekend_price::numeric, p.peak_start_time::time, p.peak_end_time::time, p.min_minutes, p.max_minutes
FROM (VALUES
  ('33333333-3333-4333-8333-333333333101', '11111111-1111-4111-8111-111111111101', NULL, 'Standard Hourly Turf', 'HOURLY', 1200, 1600, 1000, 1700, '18:00', '22:00', 60, 240),
  ('33333333-3333-4333-8333-333333333102', '11111111-1111-4111-8111-111111111102', NULL, 'Court Hourly Rate', 'COURT_HOURLY', 450, 600, 400, 650, '18:00', '21:00', 60, 180),
  ('33333333-3333-4333-8333-333333333103', '11111111-1111-4111-8111-111111111103', NULL, 'Hourly Station Pass', 'HOURLY', 220, 280, 180, 300, '17:00', '22:00', 60, 360),
  ('33333333-3333-4333-8333-333333333104', '11111111-1111-4111-8111-111111111104', NULL, 'Flexible Day Pass', 'DAILY_PASS', 299, NULL, NULL, 349, NULL, NULL, 60, 180),
  ('33333333-3333-4333-8333-333333333105', '11111111-1111-4111-8111-111111111104', NULL, '7-Day Flex Pass', 'WEEKLY_PASS', 1199, NULL, NULL, NULL, NULL, NULL, 60, 180),
  ('33333333-3333-4333-8333-333333333106', '11111111-1111-4111-8111-111111111105', NULL, 'Per-Person Pool Session', 'PER_PERSON', 350, 420, 300, 450, '06:00', '09:00', 60, 120),
  ('33333333-3333-4333-8333-333333333107', '11111111-1111-4111-8111-111111111106', NULL, 'Per-Game Bowling', 'PER_GAME', 380, 450, 320, 480, '18:00', '22:30', 60, 180),
  ('33333333-3333-4333-8333-333333333108', '11111111-1111-4111-8111-111111111107', NULL, 'Hourly Rooftop Turf', 'HOURLY', 900, 1200, 800, 1300, '18:00', '22:00', 60, 240),
  ('33333333-3333-4333-8333-333333333109', '11111111-1111-4111-8111-111111111108', NULL, 'Court Hourly', 'COURT_HOURLY', 600, 800, 500, 850, '17:30', '21:30', 60, 180),
  ('33333333-3333-4333-8333-333333333209', '11111111-1111-4111-8111-111111111109', NULL, 'Standard', 'HOURLY', 1100, 1430, 935, 1540, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333210', '11111111-1111-4111-8111-111111111110', NULL, 'Standard', 'HOURLY', 950, 1235, 808, 1330, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333211', '11111111-1111-4111-8111-111111111111', NULL, 'Standard', 'HOURLY', 900, 1170, 765, 1260, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333212', '11111111-1111-4111-8111-111111111112', NULL, 'Standard', 'COURT_HOURLY', 450, 585, 383, 630, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333213', '11111111-1111-4111-8111-111111111113', NULL, 'Standard', 'COURT_HOURLY', 400, 520, 340, 560, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333214', '11111111-1111-4111-8111-111111111114', NULL, 'Standard', 'PER_SESSION', 250, 325, 213, 350, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333215', '11111111-1111-4111-8111-111111111115', NULL, 'Standard', 'DAILY_PASS', 300, 390, 255, 420, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333216', '11111111-1111-4111-8111-111111111116', NULL, 'Standard', 'COURT_HOURLY', 700, 910, 595, 980, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333217', '11111111-1111-4111-8111-111111111117', NULL, 'Standard', 'PER_GAME', 350, 455, 298, 490, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333218', '11111111-1111-4111-8111-111111111118', NULL, 'Standard', 'HOURLY', 200, 260, 170, 280, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333219', '11111111-1111-4111-8111-111111111119', NULL, 'Standard', 'HOURLY', 600, 780, 510, 840, '18:00', '22:00', 60, 180),
  ('33333333-3333-4333-8333-333333333220', '11111111-1111-4111-8111-111111111120', NULL, 'Standard', 'COURT_HOURLY', 200, 260, 170, 280, '18:00', '22:00', 60, 180)
) AS p (id, venue_id, resource_id, name, pricing_model, base_price, peak_hour_price, off_peak_price, weekend_price, peak_start_time, peak_end_time, min_minutes, max_minutes)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.operating_hours (venue_id, day_of_week, open_time, close_time)
SELECT v.id, d, '06:00', '23:00'
FROM public.venues v CROSS JOIN generate_series(0, 6) AS d
WHERE v.owner_id = '44444444-4444-4444-8444-444444444401'
ON CONFLICT (venue_id, day_of_week) DO NOTHING;

COMMIT;

-- Should say 20.
SELECT COUNT(*) AS arenas_ready_to_book FROM public.venues WHERE owner_id = '44444444-4444-4444-8444-444444444401' AND approval_status = 'APPROVED';
