
-- =============================================
-- BLKRAYY HUB — Complete Database Schema
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 1. PROFILES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  username TEXT NOT NULL UNIQUE,
  total_score BIGINT DEFAULT 0 NOT NULL,
  playtime_seconds BIGINT DEFAULT 0 NOT NULL,
  rayy_coins NUMERIC(12,2) DEFAULT 100 NOT NULL,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'owner')) NOT NULL,
  is_banned BOOLEAN DEFAULT FALSE NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- =============================================
-- 2. GAME RESULTS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.game_results (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  game_type TEXT NOT NULL CHECK (game_type IN ('tap_speed', 'reaction_timing')),
  score INTEGER DEFAULT 0 NOT NULL,
  coins_earned NUMERIC(10,2) DEFAULT 0 NOT NULL,
  duration_seconds INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- 3. CURRENCY TRANSACTIONS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.currency_transactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('earn', 'spend', 'admin_adjust')),
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- 4. DAILY REWARDS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.daily_rewards (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  claimed_date DATE NOT NULL,
  streak_count INTEGER DEFAULT 1 NOT NULL,
  coins_awarded NUMERIC(10,2) DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, claimed_date)
);

-- =============================================
-- 5. UPDATE LOGS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.update_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  version TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- 6. SYSTEM SETTINGS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.system_settings (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Default settings
INSERT INTO public.system_settings (key, value) VALUES
  ('maintenance_mode', 'false'),
  ('tap_speed_coins_per_tap', '0.5'),
  ('reaction_coins_multiplier', '0.1'),
  ('daily_reward_base', '50'),
  ('daily_reward_streak_bonus', '10'),
  ('signup_bonus', '100')
ON CONFLICT (key) DO NOTHING;

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.currency_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.update_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- PROFILES RLS
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- GAME RESULTS RLS
CREATE POLICY "Game results viewable by everyone" ON public.game_results
  FOR SELECT USING (true);
CREATE POLICY "Users can insert their own game results" ON public.game_results
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- CURRENCY TRANSACTIONS RLS
CREATE POLICY "Users can view their own transactions" ON public.currency_transactions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own transactions" ON public.currency_transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- DAILY REWARDS RLS
CREATE POLICY "Users can view their own daily rewards" ON public.daily_rewards
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own daily rewards" ON public.daily_rewards
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- UPDATE LOGS RLS
CREATE POLICY "Update logs viewable by everyone" ON public.update_logs
  FOR SELECT USING (true);
CREATE POLICY "Only owners can insert update logs" ON public.update_logs
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'owner')
  );
CREATE POLICY "Only owners can delete update logs" ON public.update_logs
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'owner')
  );

-- SYSTEM SETTINGS RLS
CREATE POLICY "System settings viewable by everyone" ON public.system_settings
  FOR SELECT USING (true);
CREATE POLICY "Only owners can modify system settings" ON public.system_settings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'owner')
  );

-- =============================================
-- REALTIME PUBLICATION
-- =============================================
DROP PUBLICATION IF EXISTS supabase_realtime;
CREATE PUBLICATION supabase_realtime FOR TABLE
  public.profiles,
  public.game_results,
  public.currency_transactions,
  public.daily_rewards,
  public.update_logs,
  public.system_settings;

-- =============================================
-- INDEXES for performance
-- =============================================
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_total_score ON public.profiles(total_score DESC);
CREATE INDEX IF NOT EXISTS idx_game_results_user_id ON public.game_results(user_id);
CREATE INDEX IF NOT EXISTS idx_game_results_created_at ON public.game_results(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_currency_tx_user_id ON public.currency_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_rewards_user_id ON public.daily_rewards(user_id);
CREATE INDEX IF NOT EXISTS idx_system_settings_key ON public.system_settings(key);
