
-- =============================================
-- BLKRAYY HUB — EXPANSION SCHEMA (v2.0)
-- =============================================

-- 1. EXTEND PROFILES
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_shadow_banned BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_muted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS equipped_avatar TEXT,
ADD COLUMN IF NOT EXISTS equipped_border TEXT;

-- 2. SHOP & ITEMS
CREATE TABLE IF NOT EXISTS public.items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('avatar', 'border', 'chat_color')),
  price NUMERIC(12,2) NOT NULL,
  image_url TEXT,
  rarity TEXT DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  item_id UUID REFERENCES public.items(id) ON DELETE CASCADE NOT NULL,
  is_equipped BOOLEAN DEFAULT FALSE,
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, item_id)
);

-- 3. ACHIEVEMENTS
CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT,
  requirement_type TEXT NOT NULL, -- 'score', 'coins', 'games_played', 'reaction_time'
  requirement_value INTEGER NOT NULL,
  reward_coins NUMERIC(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  achievement_id UUID REFERENCES public.achievements(id) ON DELETE CASCADE NOT NULL,
  unlocked_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

-- 4. GLOBAL CHAT
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  username TEXT NOT NULL,
  content TEXT NOT NULL,
  is_announcement BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. DAILY QUESTS
CREATE TABLE IF NOT EXISTS public.quests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  reward_coins NUMERIC(10,2) NOT NULL,
  goal_type TEXT NOT NULL, -- 'play_games', 'earn_coins', 'reach_score'
  goal_value INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_quests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  quest_id UUID REFERENCES public.quests(id) ON DELETE CASCADE NOT NULL,
  current_value INTEGER DEFAULT 0,
  is_completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, quest_id)
);

-- 6. CLANS & TEAMS
CREATE TABLE IF NOT EXISTS public.clans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  tag TEXT NOT NULL UNIQUE,
  owner_id UUID REFERENCES auth.users(id) NOT NULL,
  member_count INTEGER DEFAULT 1,
  total_clan_score BIGINT DEFAULT 0,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.clan_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  clan_id UUID REFERENCES public.clans(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('member', 'officer', 'owner')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 7. ADMIN BROADCASTS
CREATE TABLE IF NOT EXISTS public.broadcasts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  message TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  type TEXT DEFAULT 'info' CHECK (type IN ('info', 'warning', 'success', 'error')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

-- 8. SYSTEM SETTINGS EXTENSION
INSERT INTO public.system_settings (key, value) VALUES
  ('economy_multiplier', '1.0'),
  ('global_broadcast_message', ''),
  ('active_quest_id', NULL),
  ('min_level_for_chat', '1')
ON CONFLICT (key) DO NOTHING;

-- 9. SECURITY (RLS)
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clan_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.broadcasts ENABLE ROW LEVEL SECURITY;

-- Item Policies
CREATE POLICY "Items are viewable by everyone" ON public.items FOR SELECT USING (true);
CREATE POLICY "User items viewable by owner" ON public.user_items FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can buy items" ON public.user_items FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Chat Policies
CREATE POLICY "Messages viewable by everyone" ON public.messages FOR SELECT USING (true);
CREATE POLICY "Users can post messages if not muted" ON public.messages FOR INSERT 
  WITH CHECK (
    auth.uid() = user_id AND 
    NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_muted = TRUE)
  );

-- Broadcast Policies
CREATE POLICY "Broadcasts viewable by everyone" ON public.broadcasts FOR SELECT USING (true);

-- Clan Policies
CREATE POLICY "Clans viewable by everyone" ON public.clans FOR SELECT USING (true);
CREATE POLICY "Clan members viewable by everyone" ON public.clan_members FOR SELECT USING (true);

-- 10. REALTIME PUBLICATION EXTENSION
ALTER PUBLICATION supabase_realtime ADD TABLE 
  public.messages, 
  public.broadcasts, 
  public.user_quests, 
  public.clans, 
  public.system_settings;

-- 11. HELPER: Auto-delete old messages (keep last 100)
-- This would normally be a cron job, but for now we rely on app-side cleanup or manual admin wipes.
