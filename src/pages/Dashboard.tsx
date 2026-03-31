import React from 'react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame, Coins, Trophy, Clock, Gamepad2, ChevronRight, Zap, Star } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import Layout from '@/components/Layout';
import { ROUTE_PATHS, formatCoins, formatPlaytime, DAILY_REWARD_CONFIG, GAME_CONFIG } from '@/lib/index';
import type { GameResult, UpdateLog } from '@/lib/index';
import { toast } from 'sonner';

export default function Dashboard() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [canClaim, setCanClaim] = useState(false);
  const [streakCount, setStreakCount] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [recentGames, setRecentGames] = useState<GameResult[]>([]);
  const [updateLogs, setUpdateLogs] = useState<UpdateLog[]>([]);
  const [userRank, setUserRank] = useState<number | null>(null);

  useEffect(() => {
    if (!profile) return;
    checkDailyReward();
    fetchRecentGames();
    fetchUpdateLogs();
    fetchUserRank();
  }, [profile?.user_id]);

  const checkDailyReward = async () => {
    if (!profile) return;
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('daily_rewards')
      .select('*')
      .eq('user_id', profile.user_id)
      .eq('claimed_date', today)
      .single();
    setCanClaim(!data);
    if (data) setStreakCount(data.streak_count);
    else {
      const { data: lastReward } = await supabase
        .from('daily_rewards')
        .select('streak_count')
        .eq('user_id', profile.user_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      setStreakCount(lastReward?.streak_count ?? 0);
    }
  };

  const fetchRecentGames = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('game_results')
      .select('*')
      .eq('user_id', profile.user_id)
      .order('created_at', { ascending: false })
      .limit(5);
    if (data) setRecentGames(data as GameResult[]);
  };

  const fetchUpdateLogs = async () => {
    const { data } = await supabase
      .from('update_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(3);
    if (data) setUpdateLogs(data as UpdateLog[]);
  };

  const fetchUserRank = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('profiles')
      .select('user_id, total_score')
      .gte('total_score', profile.total_score)
      .neq('is_banned', true);
    if (data) setUserRank(data.length);
  };

  const claimDailyReward = async () => {
    if (!profile || !canClaim || claiming) return;
    setClaiming(true);
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    const { data: lastReward } = await supabase
      .from('daily_rewards')
      .select('*')
      .eq('user_id', profile.user_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    const newStreak = lastReward?.claimed_date === yesterday ? (lastReward.streak_count + 1) : 1;
    const bonus = Math.min(newStreak * DAILY_REWARD_CONFIG.streak_bonus_per_day, DAILY_REWARD_CONFIG.max_streak_bonus);
    const totalCoins = DAILY_REWARD_CONFIG.base_coins + bonus;

    const { error } = await supabase.from('daily_rewards').insert({
      user_id: profile.user_id,
      claimed_date: today,
      streak_count: newStreak,
      coins_awarded: totalCoins,
    });

    if (!error) {
      await supabase.from('profiles').update({
        rayy_coins: profile.rayy_coins + totalCoins,
      }).eq('user_id', profile.user_id);

      await supabase.from('currency_transactions').insert({
        user_id: profile.user_id,
        amount: totalCoins,
        type: 'earn',
        description: `Daily reward - Day ${newStreak} streak`,
      });

      setCanClaim(false);
      setStreakCount(newStreak);
      await refreshProfile();
      toast.success(`🔥 Day ${newStreak} streak! +${totalCoins} RAYY Coins`, { duration: 4000 });
    }
    setClaiming(false);
  };

  const stagger = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08 } },
  };
  const fadeUp = {
    hidden: { opacity: 0, y: 16 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 35 } },
  };

  return (
    <Layout title="BLKRAYY HUB">
      <motion.div variants={stagger} initial="hidden" animate="visible" className="p-4 space-y-4">
        {/* Welcome Banner */}
        <motion.div variants={fadeUp}>
          <div className="rounded-2xl p-5 relative overflow-hidden border border-primary/20"
            style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270 / 0.15) 0%, oklch(0.72 0.22 190 / 0.08) 100%)', boxShadow: '0 4px 24px oklch(0.65 0.28 270 / 0.15)' }}>
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-8 translate-x-8"
              style={{ background: 'radial-gradient(circle, oklch(0.65 0.28 270), transparent)' }} />
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Welcome back</p>
            <h2 className="text-2xl font-bold text-foreground mb-3" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
              {profile?.username ?? 'Player'}
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <StatChip icon={<Trophy className="w-3.5 h-3.5" />} label="Score" value={profile?.total_score?.toLocaleString() ?? '0'} color="primary" />
              <StatChip icon={<Clock className="w-3.5 h-3.5" />} label="Playtime" value={formatPlaytime(profile?.playtime_seconds ?? 0)} color="accent" />
              <StatChip icon={<Star className="w-3.5 h-3.5" />} label="Rank" value={userRank ? `#${userRank}` : '—'} color="primary" />
            </div>
          </div>
        </motion.div>

        {/* Daily Reward */}
        <motion.div variants={fadeUp}>
          <div className={`rounded-2xl p-4 border transition-all duration-300 ${canClaim ? 'border-accent/40' : 'border-border/30'}`}
            style={{ background: 'oklch(0.16 0.03 250)', boxShadow: canClaim ? '0 4px 24px oklch(0.72 0.22 190 / 0.2)' : 'none' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: canClaim ? 'oklch(0.72 0.22 190 / 0.15)' : 'oklch(0.22 0.04 250)' }}>
                  <Flame className={`w-5 h-5 ${canClaim ? 'text-accent' : 'text-muted-foreground'}`} />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Daily Reward</p>
                  <p className="text-xs text-muted-foreground">
                    {canClaim
                      ? `+${DAILY_REWARD_CONFIG.base_coins + Math.min((streakCount + 1) * DAILY_REWARD_CONFIG.streak_bonus_per_day, DAILY_REWARD_CONFIG.max_streak_bonus)} coins available`
                      : `Day ${streakCount} streak ✅`}
                  </p>
                </div>
              </div>
              <button
                onClick={claimDailyReward}
                disabled={!canClaim || claiming}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-[0.96] ${
                  canClaim
                    ? 'text-accent-foreground'
                    : 'bg-muted/30 text-muted-foreground cursor-not-allowed'
                }`}
                style={canClaim ? {
                  background: 'linear-gradient(135deg, oklch(0.72 0.22 190), oklch(0.62 0.22 200))',
                  boxShadow: '0 4px 12px oklch(0.72 0.22 190 / 0.4)'
                } : undefined}
              >
                {claiming ? '...' : canClaim ? 'Claim!' : 'Claimed'}
              </button>
            </div>
            {streakCount > 0 && (
              <div className="mt-3 flex gap-1">
                {Array.from({ length: Math.min(streakCount, 7) }).map((_, i) => (
                  <div key={i} className="flex-1 h-1.5 rounded-full bg-accent/70" />
                ))}
                {Array.from({ length: Math.max(7 - streakCount, 0) }).map((_, i) => (
                  <div key={i} className="flex-1 h-1.5 rounded-full bg-muted/50" />
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Quick Games */}
        <motion.div variants={fadeUp}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider" style={{ fontFamily: 'Rajdhani, sans-serif' }}>Quick Play</h3>
            <button onClick={() => navigate(ROUTE_PATHS.GAMES)} className="text-xs text-primary flex items-center gap-1">
              All Games <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <GameCard
              icon={GAME_CONFIG.tap_speed.icon}
              name={GAME_CONFIG.tap_speed.name}
              desc="10 second tap battle"
              gradient="oklch(0.65 0.28 270)"
              onClick={() => navigate(ROUTE_PATHS.GAME_TAP)}
            />
            <GameCard
              icon={GAME_CONFIG.reaction_timing.icon}
              name={GAME_CONFIG.reaction_timing.name}
              desc="Test your reflexes"
              gradient="oklch(0.72 0.22 190)"
              onClick={() => navigate(ROUTE_PATHS.GAME_REACTION)}
            />
          </div>
        </motion.div>

        {/* RAYY Coins */}
        <motion.div variants={fadeUp}>
          <div className="rounded-2xl p-4 border border-primary/20"
            style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270 / 0.1), oklch(0.16 0.03 250))', boxShadow: '0 4px 16px oklch(0.65 0.28 270 / 0.1)' }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/30">
                <Coins className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">RAYY Coins Balance</p>
                <p className="text-2xl font-bold text-primary font-mono">
                  {formatCoins(profile?.rayy_coins ?? 0)}
                </p>
              </div>
              <div className="ml-auto">
                <Zap className="w-5 h-5 text-primary/40" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Recent Games */}
        {recentGames.length > 0 && (
          <motion.div variants={fadeUp}>
            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-3" style={{ fontFamily: 'Rajdhani, sans-serif' }}>Recent Games</h3>
            <div className="space-y-2">
              {recentGames.map((game) => (
                <div key={game.id} className="flex items-center justify-between p-3 rounded-xl border border-border/30"
                  style={{ background: 'oklch(0.16 0.03 250)' }}>
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{game.game_type === 'tap_speed' ? '👆' : '⚡'}</span>
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {game.game_type === 'tap_speed' ? 'Tap Speed' : 'Reaction Timing'}
                      </p>
                      <p className="text-xs text-muted-foreground">{new Date(game.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary font-mono">{game.score.toLocaleString()}</p>
                    <p className="text-xs text-accent">+{game.coins_earned} 🪙</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Update Logs */}
        {updateLogs.length > 0 && (
          <motion.div variants={fadeUp}>
            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-3" style={{ fontFamily: 'Rajdhani, sans-serif' }}>Update Logs</h3>
            <div className="space-y-2">
              {updateLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl border border-border/30"
                  style={{ background: 'oklch(0.16 0.03 250)' }}>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-bold text-foreground">{log.title}</p>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">v{log.version}</span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{log.content}</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">{new Date(log.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </motion.div>
    </Layout>
  );
}

function StatChip({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: 'primary' | 'accent' }) {
  return (
    <div className="flex flex-col gap-1 p-2 rounded-xl bg-background/30 border border-border/30">
      <div className={`flex items-center gap-1 text-${color}`}>
        {icon}
        <span className="text-[10px] uppercase tracking-wider font-semibold">{label}</span>
      </div>
      <span className="text-sm font-bold text-foreground font-mono">{value}</span>
    </div>
  );
}

function GameCard({ icon, name, desc, gradient, onClick }: { icon: string; name: string; desc: string; gradient: string; onClick: () => void }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      className="p-4 rounded-2xl border text-left w-full transition-all"
      style={{ background: `linear-gradient(135deg, ${gradient}/15, oklch(0.16 0.03 250))`, borderColor: `${gradient}/30`, boxShadow: `0 4px 16px ${gradient}/10` }}
    >
      <span className="text-3xl block mb-2">{icon}</span>
      <p className="text-sm font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>{name}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
    </motion.button>
  );
}
