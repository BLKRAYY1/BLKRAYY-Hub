import React from 'react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Flame, Coins, Trophy, Clock, Gamepad2, 
  ChevronRight, Zap, Star, ShoppingBag, 
  Award, Users, Globe, LayoutGrid
} from 'lucide-react';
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
            style={{ background: 'linear-gradient(135deg, oklch(0.16 0.03 250), oklch(0.22 0.04 250))', boxShadow: '0 4px 24px oklch(0.65 0.28 270 / 0.15)' }}>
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
          </div>
        </motion.div>

        {/* Main Hub Navigation */}
        <motion.div variants={fadeUp} className="grid grid-cols-2 gap-3">
          <HubCard icon={<ShoppingBag />} label="Neon Market" desc="Upgrade your look" onClick={() => navigate(ROUTE_PATHS.SHOP)} color="primary" />
          <HubCard icon={<Zap />} label="Challenges" desc="Daily quests & goals" onClick={() => navigate(ROUTE_PATHS.CHALLENGES)} color="accent" />
          <HubCard icon={<Users />} label="Neon Clans" desc="Join the community" onClick={() => navigate(ROUTE_PATHS.CLANS)} color="primary" />
          <HubCard icon={<Gamepad2 />} label="Games Hub" desc="Play and earn" onClick={() => navigate(ROUTE_PATHS.GAMES)} color="accent" />
        </motion.div>

        {/* Recent Games */}
        {recentGames.length > 0 && (
          <motion.div variants={fadeUp}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-foreground uppercase tracking-wider" style={{ fontFamily: 'Rajdhani, sans-serif' }}>Recent Activity</h3>
              <button onClick={() => navigate(ROUTE_PATHS.GAMES)} className="text-[10px] font-bold text-primary uppercase">View All</button>
            </div>
            <div className="space-y-2">
              {recentGames.map((game) => (
                <div key={game.id} className="flex items-center justify-between p-3 rounded-xl border border-border/30 bg-muted/10">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{game.game_type === 'tap_speed' ? '👆' : '⚡'}</span>
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {game.game_type === 'tap_speed' ? 'Tap Speed' : 'Reaction Timing'}
                      </p>
                      <p className="text-[10px] text-muted-foreground">{new Date(game.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary font-mono">{game.score.toLocaleString()}</p>
                    <p className="text-[10px] text-accent font-bold">+{game.coins_earned} 🪙</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Update Logs */}
        {updateLogs.length > 0 && (
          <motion.div variants={fadeUp}>
            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-3" style={{ fontFamily: 'Rajdhani, sans-serif' }}>v2.0 EXPANSION LOGS</h3>
            <div className="space-y-2">
              {updateLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl border border-border/30 bg-muted/5">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-bold text-foreground">{log.title}</p>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-black">v{log.version}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed">{log.content}</p>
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
        <span className="text-[9px] uppercase tracking-wider font-bold">{label}</span>
      </div>
      <span className="text-sm font-bold text-foreground font-mono">{value}</span>
    </div>
  );
}

function HubCard({ icon, label, desc, onClick, color }: { icon: React.ReactNode; label: string; desc: string; onClick: () => void; color: 'primary' | 'accent' }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      className={`p-4 rounded-3xl border text-left w-full transition-all flex flex-col gap-3 relative overflow-hidden`}
      style={{ 
        background: 'oklch(0.16 0.03 250)', 
        borderColor: 'oklch(0.28 0.045 250 / 0.5)'
      }}
    >
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center bg-${color}/10 border border-${color}/30 text-${color}`}>
        {React.cloneElement(icon as React.ReactElement, { className: 'w-5 h-5' })}
      </div>
      <div>
        <p className="text-sm font-black text-foreground uppercase tracking-tight" style={{ fontFamily: 'Rajdhani, sans-serif' }}>{label}</p>
        <p className="text-[10px] text-muted-foreground font-medium">{desc}</p>
      </div>
    </motion.button>
  );
}
