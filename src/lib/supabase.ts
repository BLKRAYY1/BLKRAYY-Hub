import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          username: string;
          total_score: number;
          playtime_seconds: number;
          rayy_coins: number;
          role: 'user' | 'owner';
          is_banned: boolean;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      game_results: {
        Row: {
          id: string;
          user_id: string;
          game_type: string;
          score: number;
          coins_earned: number;
          duration_seconds: number;
          created_at: string;
        };
      };
      daily_rewards: {
        Row: {
          id: string;
          user_id: string;
          claimed_date: string;
          streak_count: number;
          coins_awarded: number;
          created_at: string;
        };
      };
      currency_transactions: {
        Row: {
          id: string;
          user_id: string;
          amount: number;
          type: string;
          description: string;
          created_at: string;
        };
      };
      update_logs: {
        Row: {
          id: string;
          title: string;
          content: string;
          version: string;
          created_by: string;
          created_at: string;
        };
      };
      system_settings: {
        Row: {
          id: string;
          key: string;
          value: string;
          updated_at: string;
        };
      };
    };
  };
};
