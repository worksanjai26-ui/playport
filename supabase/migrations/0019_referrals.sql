-- 0019: Invite codes and referral coins. Run after 0018.
-- Every player gets one random code of their own. An account can use somebody's
-- code once, ever. Only the server reads and writes these tables.

CREATE TABLE IF NOT EXISTS public.referral_codes (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE CHECK (code ~ '^PLAY-[A-Z2-9]{6}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.referral_claims (
  -- The primary key is what makes a code usable only once per account.
  friend_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  inviter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  friend_coins INTEGER NOT NULL CHECK (friend_coins >= 0),
  inviter_coins INTEGER NOT NULL CHECK (inviter_coins >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT referral_claims_not_self CHECK (friend_id <> inviter_id)
);
CREATE INDEX IF NOT EXISTS referral_claims_inviter_idx ON public.referral_claims (inviter_id);
-- Two people can't use each other's codes.
CREATE UNIQUE INDEX IF NOT EXISTS referral_claims_one_way
  ON public.referral_claims (LEAST(friend_id, inviter_id), GREATEST(friend_id, inviter_id));

ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.referral_codes, public.referral_claims FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.referral_codes, public.referral_claims TO service_role;
