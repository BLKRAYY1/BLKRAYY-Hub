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
  SHOP: '/shop',
  CHALLENGES: '/challenges',
  CLANS: '/clans',
  CHAT: '/chat',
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
  is_shadow_banned: boolean;
  is_muted: boolean;
  avatar_url?: string;
  equipped_avatar?: string;
  equipped_border?: string;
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
  equipped_avatar?: string;
  equipped_border?: string;
}

export interface AdminStats {
  total_users: number;
  active_users_today: number;
  total_games_played: number;
  total_coins_in_circulation: number;
  banned_users: number;
}

export interface Item {
  id: string;
  name: string;
  type: 'avatar' | 'border' | 'chat_color';
  price: number;
  image_url?: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface UserItem {
  id: string;
  user_id: string;
  item_id: string;
  is_equipped: boolean;
  purchased_at: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon?: string;
  requirement_type: string;
  requirement_value: number;
  reward_coins: number;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
}

export interface Message {
  id: string;
  user_id: string;
  username: string;
  content: string;
  is_announcement: boolean;
  created_at: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  reward_coins: number;
  goal_type: string;
  goal_value: number;
}

export interface UserQuest {
  id: string;
  user_id: string;
  quest_id: string;
  current_value: number;
  is_completed: boolean;
  completed_at?: string;
}

export interface Clan {
  id: string;
  name: string;
  tag: string;
  owner_id: string;
  member_count: number;
  total_clan_score: number;
  avatar_url?: string;
  created_at: string;
}

export interface ClanMember {
  id: string;
  clan_id: string;
  user_id: string;
  role: 'member' | 'officer' | 'owner';
  joined_at: string;
}

export interface Broadcast {
  id: string;
  message: string;
  is_active: boolean;
  type: 'info' | 'warning' | 'success' | 'error';
  created_at: string;
  expires_at?: string;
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
