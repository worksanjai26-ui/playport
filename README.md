# PlayPort — Entertainment Discovery & Booking Platform

Unified Next.js (App Router), TypeScript, Tailwind CSS, Leaflet + OpenStreetMap, and Supabase PostgreSQL + PostGIS marketplace for discovering and booking entertainment venues in Chennai, Tamil Nadu.

## Architecture
- **Customer Portal** (`/`, `/explore`, `/categories`, `/venues/[id]`, `/bookings`, `/profile`)
- **Authentication** (`/login`, `/register`, `/forgot-password`)
- **Entertainment Owner Studio** (`/owner/dashboard`, `/owner/venues`, `/owner/pricing`, `/owner/availability`, `/owner/bookings`, `/owner/earnings`)
- **Platform Admin Console** (`/admin/dashboard`, `/admin/users`, `/admin/owners`, `/admin/venues`, `/admin/bookings`, `/admin/payments`, `/admin/reports`)
- **API Routes** (`/api/health`, `/api/venues`, `/api/bookings`, `/api/payments`, `/api/webhooks`, `/api/auth/logout`)

## Environment Setup
1. Copy `.env.example` to `.env.local`.
2. Create a free Supabase project at https://supabase.com and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Run SQL migrations in `supabase/migrations/`:
   - `0001_initial_schema.sql` (27 tables, PostGIS geography POINT, GiST indexes, `btree_gist` double-booking exclusion constraint)
   - `0002_rls_and_functions.sql` (RLS policies, `handle_new_user` trigger, `search_nearby_venues`, `create_booking_with_hold`, `confirm_test_booking_payment`)
4. Run `supabase/seed.sql` to populate Chennai categories, amenities, commission settings, and cancellation policies.

## Local Development & Verification
```bash
npm install
npm test
npm run build
npm run dev
```
Open `http://localhost:3000`.
