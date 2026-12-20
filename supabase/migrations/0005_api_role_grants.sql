-- PlayPort Migration 0005: table privileges for the Supabase API roles
--
-- Why: on this project the migrations run under the CLI's temporary login
-- role, so Supabase's default privileges (which only cover objects created by
-- supabase_admin / postgres) never applied. None of the public tables were
-- reachable by anon, authenticated or service_role ("permission denied").
--
-- Row Level Security still decides WHICH rows a user can touch. These grants
-- only decide which kinds of statement are allowed at all, and they are kept
-- deliberately narrow: tables that change only through database functions or
-- the service role are read-only for signed-in users.
--
-- RULE FOR FUTURE MIGRATIONS: end every migration that creates a table with
-- the matching GRANT lines (or re-run the "baseline grants" block below).

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- ---------------------------------------------------------
-- Baseline grants
-- ---------------------------------------------------------
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Tables created by later migrations get the same baseline automatically
-- (only possible when the migration role may act for `postgres`).
DO $$
BEGIN
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT ALL ON TABLES TO service_role;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT ALL ON SEQUENCES TO service_role;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT SELECT ON TABLES TO anon;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO authenticated;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Could not set default privileges for postgres; add GRANTs to each new migration instead.';
END $$;

-- ---------------------------------------------------------
-- Tighten: private tables are not readable without signing in
-- ---------------------------------------------------------
REVOKE ALL ON
  public.users, public.user_roles, public.owners, public.admin_profiles,
  public.bookings, public.booking_items, public.payments, public.refunds,
  public.slot_reservations, public.audit_logs, public.notifications,
  public.conversations, public.conversation_participants, public.messages,
  public.support_tickets, public.favorites, public.venue_documents,
  public.feed_interactions
FROM anon;

-- ---------------------------------------------------------
-- Tighten: tables changed only by database functions / service role
-- ---------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE ON
  public.bookings, public.booking_items, public.payments, public.refunds,
  public.slot_reservations, public.audit_logs
FROM authenticated;

-- ---------------------------------------------------------
-- Re-apply the 0004 restrictions (the blanket grants above would undo them)
-- ---------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE ON public.conversations FROM anon, authenticated;
REVOKE INSERT, DELETE ON public.conversation_participants FROM anon, authenticated;
REVOKE UPDATE ON public.conversation_participants FROM anon, authenticated;
GRANT UPDATE (unread_count, last_read_at) ON public.conversation_participants TO authenticated;
REVOKE UPDATE, DELETE ON public.messages FROM anon, authenticated;

REVOKE INSERT, UPDATE, DELETE ON public.users FROM anon, authenticated;
GRANT UPDATE (
  full_name, phone, avatar_url, default_city,
  username, bio, location, favorite_sports, preferred_locations,
  notification_settings, privacy_settings
) ON public.users TO authenticated;

-- Role changes: only through the admin API (service role) or an admin's
-- own policy-checked session; never anonymously.
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM anon;
