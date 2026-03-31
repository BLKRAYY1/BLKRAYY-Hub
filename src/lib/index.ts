// ============================================================
// ROUTE PATHS
// ============================================================
export const ROUTE_PATHS = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  DASHBOARD: '/dashboard',
  GAMES: '/games',
  GAME_TAP: '/games/tap-speed',
  GAME_REACTION: '/games/reaction-timing',
  LEADERBOARD: '/leaderboard',
  PROFILE: '/profile',
  ADMIN: '/admin',
  ADMIN_USERS: '/admin/users',
  ADMIN_SETTINGS: '/admin/settings',
  ADMIN_LOGS: '/admin/logs',
};

// ============================================================
// TYPES
// ============================================================
export interface UserProfile {
  id: string;
  user_id: string;
  username: string;
  total_score: number;
  playtime_seconds: number;
  rayy_coins: number;
  role: 'user' | 'owner';
  is_banned: boolean;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface GameResult {
  id: string;
  user_id: string;
  game_type: 'tap_speed' | 'reaction_timing';
  score: number;
  coins_earned: number;
  duration_seconds: number;
  created_at: string;
}

export interface CurrencyTransaction {
  id: string;
  user_id: string;
  amount: number;
  type: 'earn' | 'spend' | 'admin_adjust';
  description: string;
  created_at: string;
}

export interface DailyReward {
  id: string;
  user_id: string;
  claimed_date: string;
  streak_count: number;
  coins_awarded: number;
  created_at: string;
}

export interface UpdateLog {
  id: string;
  title: string;
  content: string;
  version: string;
  created_by: string;
  created_at: string;
}

export interface SystemSettings {
  id: string;
  key: string;
  value: string;
  updated_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  username: string;
  total_score: number;
  rayy_coins: number;
  playtime_seconds: number;
  avatar_url?: string;
}

export interface AdminStats {
  total_users: number;
  active_users_today: number;
  total_games_played: number;
  total_coins_in_circulation: number;
  banned_users: number;
}

// ============================================================
// CONSTANTS
// ============================================================
export const GAME_CONFIG = {
  tap_speed: {
    name: 'Tap Speed',
    description: 'Tap as fast as you can in 10 seconds!',
    icon: '👆',
    duration: 10,
    coins_per_tap: 0.5,
    score_multiplier: 1,
    color: 'primary',
  },
  reaction_timing: {
    name: 'Reaction Timing',
    description: 'React to the signal as fast as possible!',
    icon: '⚡',
    duration: 5,
    coins_per_ms: 0.01,
    score_multiplier: 10,
    color: 'accent',
  },
};

export const DAILY_REWARD_CONFIG = {
  base_coins: 50,
  streak_bonus_per_day: 10,
  max_streak_bonus: 200,
};

export const OWNER_EMAIL = 'owner@blkrayy.com';
export const APP_NAME = 'BLKRAYY HUB';
export const CURRENCY_NAME = 'RAYY Coins';

export function formatCoins(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)}K`;
  return amount.toFixed(0);
}

export function formatPlaytime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function getInitials(username: string): string {
  return username.slice(0, 2).toUpperCase();
}
