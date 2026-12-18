-- PlayPort Mobile App & Social Ecosystem Upgrade
-- Migration 0003: Profile Extensions, Home Feed Promotions/Updates/Offers,
-- Community Posts & Reels, Comments, Follows, and Arena/Personal Messaging

-- =========================================================
-- 1. EXTENDED PROFILE & PREFERENCES ON public.users
-- =========================================================

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS username TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS location TEXT DEFAULT 'Chennai, India',
  ADD COLUMN IF NOT EXISTS favorite_sports TEXT[] NOT NULL DEFAULT ARRAY['Football', 'Badminton'],
  ADD COLUMN IF NOT EXISTS preferred_locations TEXT[] NOT NULL DEFAULT ARRAY['Velachery', 'OMR'],
  ADD COLUMN IF NOT EXISTS notification_settings JSONB NOT NULL DEFAULT '{"bookingAlerts": true, "messageAlerts": true, "promoOffers": true, "communityActivity": true}'::jsonb,
  ADD COLUMN IF NOT EXISTS privacy_settings JSONB NOT NULL DEFAULT '{"publicProfile": true, "showOnlineStatus": true, "allowDirectMessages": true}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_users_username_lower ON public.users (lower(username));

-- =========================================================
-- 2. HOME FEED: SPONSORED ADS, SPORTS UPDATES & OFFERS
-- =========================================================

CREATE TABLE IF NOT EXISTS public.promotions_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL CHECK (kind IN ('SPONSORED_AD', 'SPORTS_UPDATE', 'OFFER')),
  title TEXT NOT NULL,
  subtitle TEXT,
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'IMAGE' CHECK (media_type IN ('IMAGE', 'VIDEO')),
  sponsor_name TEXT,
  venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  sport_tag TEXT,
  city TEXT NOT NULL DEFAULT 'Chennai',
  promo_code TEXT,
  discount_text TEXT,
  valid_until TIMESTAMPTZ,
  cta_label TEXT NOT NULL DEFAULT 'Explore Now',
  cta_href TEXT NOT NULL DEFAULT '/explore',
  is_sponsored BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  likes_count INTEGER NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.feed_interactions (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.promotions_updates(id) ON DELETE CASCADE,
  interaction_type TEXT NOT NULL CHECK (interaction_type IN ('LIKE', 'SAVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, item_id, interaction_type)
);

-- =========================================================
-- 3. COMMUNITY POSTS, REELS, COMMENTS & FOLLOWS
-- =========================================================

CREATE TABLE IF NOT EXISTS public.community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  post_type TEXT NOT NULL DEFAULT 'POST' CHECK (post_type IN ('POST', 'REEL')),
  media_url TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'IMAGE' CHECK (media_type IN ('IMAGE', 'VIDEO')),
  thumbnail_url TEXT,
  caption TEXT NOT NULL,
  hashtags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  sport_category TEXT NOT NULL DEFAULT 'Football',
  venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  location_name TEXT,
  likes_count INTEGER NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  comments_count INTEGER NOT NULL DEFAULT 0 CHECK (comments_count >= 0),
  shares_count INTEGER NOT NULL DEFAULT 0 CHECK (shares_count >= 0),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.community_post_interactions (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  interaction_type TEXT NOT NULL CHECK (interaction_type IN ('LIKE', 'SAVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id, interaction_type)
);

CREATE TABLE IF NOT EXISTS public.community_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (length(trim(body)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_follows (
  follower_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

-- =========================================================
-- 4. MESSAGING: ARENA CONVERSATIONS & PERSONAL DMs
-- =========================================================

CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL CHECK (kind IN ('ARENA', 'DIRECT')),
  venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  title TEXT,
  last_message_preview TEXT,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.conversation_participants (
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  unread_count INTEGER NOT NULL DEFAULT 0 CHECK (unread_count >= 0),
  last_read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  body TEXT NOT NULL DEFAULT '',
  attachment_url TEXT,
  attachment_type TEXT CHECK (attachment_type IN ('IMAGE', 'VIDEO')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (length(trim(body)) > 0 OR attachment_url IS NOT NULL)
);

-- =========================================================
-- 5. INDEXES & UPDATED_AT TRIGGERS
-- =========================================================

CREATE INDEX IF NOT EXISTS idx_promotions_kind_active ON public.promotions_updates (kind, is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_type_created ON public.community_posts (post_type, is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_author ON public.community_posts (author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_comments_post ON public.community_comments (post_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_conversations_kind_last ON public.conversations (kind, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON public.messages (conversation_id, created_at ASC);

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'promotions_updates', 'community_posts', 'community_comments', 'conversations'
  ]
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I; CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl, tbl, tbl
    );
  END LOOP;
END $$;

-- =========================================================
-- 6. ROW LEVEL SECURITY POLICIES
-- =========================================================

ALTER TABLE public.promotions_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feed_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_post_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Public reads for active promotions/updates & published community content
CREATE POLICY promotions_public_read ON public.promotions_updates
  FOR SELECT USING (is_active = TRUE OR public.is_admin(auth.uid()));

CREATE POLICY promotions_admin_manage ON public.promotions_updates
  FOR ALL USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY feed_interactions_self ON public.feed_interactions
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY community_posts_public_read ON public.community_posts
  FOR SELECT USING (is_published = TRUE OR auth.uid() = author_id OR public.is_admin(auth.uid()));

CREATE POLICY community_posts_author_insert ON public.community_posts
  FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY community_posts_author_update ON public.community_posts
  FOR UPDATE USING (auth.uid() = author_id OR public.is_admin(auth.uid()));

CREATE POLICY community_posts_author_delete ON public.community_posts
  FOR DELETE USING (auth.uid() = author_id OR public.is_admin(auth.uid()));

CREATE POLICY community_interactions_self ON public.community_post_interactions
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY community_comments_read ON public.community_comments
  FOR SELECT USING (TRUE);

CREATE POLICY community_comments_insert ON public.community_comments
  FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY community_comments_delete ON public.community_comments
  FOR DELETE USING (auth.uid() = author_id OR public.is_admin(auth.uid()));

CREATE POLICY user_follows_read ON public.user_follows
  FOR SELECT USING (TRUE);

CREATE POLICY user_follows_self ON public.user_follows
  FOR ALL USING (auth.uid() = follower_id)
  WITH CHECK (auth.uid() = follower_id);

-- Strict Messaging Isolation: Participants only
CREATE POLICY conversations_participant_read ON public.conversations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversation_participants cp
      WHERE cp.conversation_id = id AND cp.user_id = auth.uid()
    ) OR public.is_admin(auth.uid())
  );

CREATE POLICY conversations_authenticated_create ON public.conversations
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY participants_read_own ON public.conversation_participants
  FOR SELECT USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.conversation_participants cp2
    WHERE cp2.conversation_id = conversation_id AND cp2.user_id = auth.uid()
  ));

CREATE POLICY participants_manage_own ON public.conversation_participants
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY participants_update_own ON public.conversation_participants
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY messages_participant_read ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversation_participants cp
      WHERE cp.conversation_id = conversation_id AND cp.user_id = auth.uid()
    )
  );

CREATE POLICY messages_participant_send ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND EXISTS (
      SELECT 1 FROM public.conversation_participants cp
      WHERE cp.conversation_id = conversation_id AND cp.user_id = auth.uid()
    )
  );
