import React from 'react';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Coins, Trophy, Clock, Flame, Gamepad2, TrendingUp } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import Layout from '@/components/Layout';
import type { GameResult, CurrencyTransaction } from '@/lib/index';
import { formatCoins, formatPlaytime, getInitials } from '@/lib/index';

export default function Profile() {
  const { profile } = useAuth();
  const [recentGames, setRecentGames] = useState<GameResult[]>([]);
  const [transactions, setTransactions] = useState<CurrencyTransaction[]>([]);
  const [streakCount, setStreakCount] = useState(0);
  const [activeTab, setActiveTab] = useState<'games' | 'coins'>('games');

  useEffect(() => {
    if (!profile) return;
    fetchRecentGames();
    fetchTransactions();
    fetchStreak();
  }, [profile?.user_id]);

  const fetchRecentGames = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('game_results')
      .select('*')
      .eq('user_id', profile.user_id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (data) setRecentGames(data as GameResult[]);
  };

  const fetchTransactions = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('currency_transactions')
      .select('*')
      .eq('user_id', profile.user_id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (data) setTransactions(data as CurrencyTransaction[]);
  };

  const fetchStreak = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('daily_rewards')
      .select('streak_count')
      .eq('user_id', profile.user_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    if (data) setStreakCount(data.streak_count);
  };

  const tapBest = Math.max(...recentGames.filter((g) => g.game_type === 'tap_speed').map((g) => g.score), 0);
  const reactionBest = Math.max(...recentGames.filter((g) => g.game_type === 'reaction_timing').map((g) => g.score), 0);
  const totalGamesPlayed = recentGames.length;

  return (
    <Layout title="Profile">
      <div className="p-4 space-y-4">
        {/* Profile Card */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rounded-2xl p-5 border border-border/30 relative overflow-hidden"
            style={{ background: 'oklch(0.16 0.03 250)', boxShadow: '0 4px 24px oklch(0.65 0.28 270 / 0.1)' }}>
            {/* BG gradient */}
            <div className="absolute top-0 right-0 w-40 h-40 rounded-full -translate-y-16 translate-x-16 opacity-10"
              style={{ background: 'radial-gradient(circle, oklch(0.65 0.28 270), transparent)' }} />

            <div className="flex items-center gap-4 mb-5">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold text-primary-foreground flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))', boxShadow: '0 0 20px oklch(0.65 0.28 270 / 0.4)' }}>
                {getInitials(profile?.username ?? 'UN')}
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>{profile?.username}</h2>
                <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold mt-1 ${
                  profile?.role === 'owner' ? 'bg-accent/20 text-accent border border-accent/30' : 'bg-primary/10 text-primary border border-primary/20'
                }`}>
                  {profile?.role === 'owner' ? '👑 Owner' : '🎮 Player'}
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3">
              <StatCard icon={<Trophy className="w-4 h-4 text-primary" />} label="Total Score" value={profile?.total_score?.toLocaleString() ?? '0'} />
              <StatCard icon={<Coins className="w-4 h-4 text-primary" />} label="RAYY Coins" value={formatCoins(profile?.rayy_coins ?? 0)} />
              <StatCard icon={<Clock className="w-4 h-4 text-accent" />} label="Playtime" value={formatPlaytime(profile?.playtime_seconds ?? 0)} />
              <StatCard icon={<Flame className="w-4 h-4 text-orange-400" />} label="Best Streak" value={`${streakCount} days`} />
            </div>
          </div>
        </motion.div>

        {/* Personal Bests */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-3" style={{ fontFamily: 'Rajdhani, sans-serif' }}>Personal Bests</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border border-primary/20" style={{ background: 'oklch(0.65 0.28 270 / 0.08)' }}>
              <p className="text-2xl mb-1">👆</p>
              <p className="text-xs text-muted-foreground">Tap Speed</p>
              <p className="text-2xl font-bold text-foreground font-mono">{tapBest}</p>
              <p className="text-xs text-muted-foreground">taps</p>
            </div>
            <div className="p-4 rounded-xl border border-accent/20" style={{ background: 'oklch(0.72 0.22 190 / 0.08)' }}>
              <p className="text-2xl mb-1">⚡</p>
              <p className="text-xs text-muted-foreground">Reaction</p>
              <p className="text-2xl font-bold text-foreground font-mono">{reactionBest.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">score</p>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
          <div className="flex gap-1 p-1 rounded-xl bg-muted/30 border border-border/30 mb-3">
            {[
              { key: 'games', label: 'Game History', icon: <Gamepad2 className="w-3.5 h-3.5" /> },
              { key: 'coins', label: 'Coin History', icon: <TrendingUp className="w-3.5 h-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as 'games' | 'coins')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === tab.key
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'games' && (
            <div className="space-y-2">
              {recentGames.length === 0 && (
                <div className="text-center py-8">
                  <Gamepad2 className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No games played yet</p>
                </div>
              )}
              {recentGames.map((game) => (
                <div key={game.id} className="flex items-center justify-between p-3 rounded-xl border border-border/30"
                  style={{ background: 'oklch(0.16 0.03 250)' }}>
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{game.game_type === 'tap_speed' ? '👆' : '⚡'}</span>
                    <div>
                      <p className="text-xs font-semibold text-foreground">{game.game_type === 'tap_speed' ? 'Tap Speed' : 'Reaction'}</p>
                      <p className="text-xs text-muted-foreground">{new Date(game.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground font-mono">{game.score.toLocaleString()}</p>
                    <p className="text-xs text-accent">+{game.coins_earned} 🪙</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'coins' && (
            <div className="space-y-2">
              {transactions.length === 0 && (
                <div className="text-center py-8">
                  <Coins className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No transactions yet</p>
                </div>
              )}
              {transactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl border border-border/30"
                  style={{ background: 'oklch(0.16 0.03 250)' }}>
                  <div>
                    <p className="text-xs font-semibold text-foreground">{tx.description}</p>
                    <p className="text-xs text-muted-foreground">{new Date(tx.created_at).toLocaleDateString()}</p>
                  </div>
                  <span className={`text-sm font-bold font-mono ${tx.amount > 0 ? 'text-accent' : 'text-destructive'}`}>
                    {tx.amount > 0 ? '+' : ''}{tx.amount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </Layout>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl bg-muted/20 border border-border/30">
      <div className="flex items-center gap-1.5 mb-1">{icon}<span className="text-xs text-muted-foreground">{label}</span></div>
      <p className="text-base font-bold text-foreground font-mono">{value}</p>
    </div>
  );
}
