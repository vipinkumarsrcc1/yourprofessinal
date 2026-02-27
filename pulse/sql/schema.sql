-- ============================================================
-- PULSE — Supabase Database Schema
-- Run this in: Supabase Dashboard → SQL Editor → Run
-- ============================================================

-- 1. Profiles (one per auth user, no real name/photo)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  codename TEXT UNIQUE NOT NULL,
  industry TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  experience TEXT NOT NULL DEFAULT '1-3',
  about TEXT DEFAULT '',
  looking_for TEXT DEFAULT '',
  interests TEXT[] DEFAULT '{}',
  hidden_talent TEXT DEFAULT '',
  target_industries TEXT[] DEFAULT '{}',
  onboarding_complete BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Swipes (pass or connect)
CREATE TABLE IF NOT EXISTS public.swipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  swiper_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  swiped_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('pass', 'connect')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(swiper_id, swiped_id)
);

-- 3. Messages (anonymous chat, match_user1 < match_user2 by convention)
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_user1_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  match_user2_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Matches VIEW (mutual connects)
CREATE OR REPLACE VIEW public.matches AS
SELECT
  LEAST(s1.swiper_id, s1.swiped_id)    AS user1_id,
  GREATEST(s1.swiper_id, s1.swiped_id) AS user2_id,
  GREATEST(s1.created_at, s2.created_at) AS matched_at
FROM public.swipes s1
JOIN public.swipes s2
  ON  s1.swiper_id = s2.swiped_id
  AND s1.swiped_id = s2.swiper_id
WHERE s1.direction = 'connect'
  AND s2.direction = 'connect'
  AND s1.swiper_id < s1.swiped_id;

-- 5. Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.swipes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Profiles: anyone logged in can read all (no photo, no real name)
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
CREATE POLICY "profiles_insert" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Swipes: users can insert & read only their own
DROP POLICY IF EXISTS "swipes_insert" ON public.swipes;
CREATE POLICY "swipes_insert" ON public.swipes
  FOR INSERT WITH CHECK (auth.uid() = swiper_id);

DROP POLICY IF EXISTS "swipes_select" ON public.swipes;
CREATE POLICY "swipes_select" ON public.swipes
  FOR SELECT USING (auth.uid() = swiper_id OR auth.uid() = swiped_id);

-- Messages: only match participants can read/write
DROP POLICY IF EXISTS "messages_select" ON public.messages;
CREATE POLICY "messages_select" ON public.messages
  FOR SELECT USING (
    auth.uid() = match_user1_id OR auth.uid() = match_user2_id
  );

DROP POLICY IF EXISTS "messages_insert" ON public.messages;
CREATE POLICY "messages_insert" ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    (auth.uid() = match_user1_id OR auth.uid() = match_user2_id)
  );

-- ============================================================
-- REALTIME (enable for messages)
-- ============================================================
-- In Supabase Dashboard → Database → Replication → enable
-- the `messages` table for realtime.

-- ============================================================
-- SEED DATA (demo profiles — optional)
-- NOTE: These won't have real auth.users entries.
-- Use the app's onboarding to create real profiles.
-- ============================================================
