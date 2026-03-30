import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Crown, Trophy, Coins, Clock, Zap } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import Layout from '@/components/Layout';
import type { LeaderboardEntry } from '@/lib/index';
import { formatCoins, formatPlaytime, getInitials } from '@/lib/index';

export default function Leaderboard() {
  const { profile } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [myRank, setMyRank] = useState<number | null>(null);

  useEffect(() => {
    fetchLeaderboard();
    const channel = supabase.channel('leaderboard_rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        fetchLeaderboard();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchLeaderboard = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('user_id, username, total_score, rayy_coins, playtime_seconds, avatar_url')
      .eq('is_banned', false)
      .order('total_score', { ascending: false })
      .limit(50);

    if (data) {
      const ranked = data.map((p, i) => ({ ...p, rank: i + 1 })) as LeaderboardEntry[];
      setEntries(ranked);
      if (profile) {
        const myEntry = ranked.find((e) => e.user_id === profile.user_id);
        setMyRank(myEntry?.rank ?? null);
      }
    }
    setLoading(false);
  };

  const getRankDisplay = (rank: number) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
    if (rank === 2) return <span className="text-base font-bold text-slate-300">#2</span>;
    if (rank === 3) return <span className="text-base font-bold text-orange-400">#3</span>;
    return <span className="text-sm font-bold text-muted-foreground">#{rank}</span>;
  };

  const getRankBorder = (rank: number) => {
    if (rank === 1) return 'border-yellow-400/50';
    if (rank === 2) return 'border-slate-400/30';
    if (rank === 3) return 'border-orange-400/30';
    return 'border-border/30';
  };

  return (
    <Layout title="Leaderboard">
      <div className="p-4 space-y-4">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>LEADERBOARD</h1>
          <p className="text-sm text-muted-foreground mt-1">Top players ranked by total score</p>
        </motion.div>

        {/* My Rank Banner */}
        {myRank && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <div className="p-3 rounded-xl border border-primary/30 flex items-center justify-between"
              style={{ background: 'oklch(0.65 0.28 270 / 0.1)' }}>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                <span className="text-sm font-bold text-foreground">Your Rank</span>
              </div>
              <span className="text-xl font-bold text-primary font-mono" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
                #{myRank}
              </span>
            </div>
          </motion.div>
        )}

        {/* Top 3 Podium */}
        {entries.length >= 3 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
            <div className="flex items-end justify-center gap-3 py-4">
              {/* 2nd Place */}
              <PodiumCard entry={entries[1]} height="h-24" labelColor="text-slate-300" />
              {/* 1st Place */}
              <PodiumCard entry={entries[0]} height="h-32" labelColor="text-yellow-400" crown />
              {/* 3rd Place */}
              <PodiumCard entry={entries[2]} height="h-20" labelColor="text-orange-400" />
            </div>
          </motion.div>
        )}

        {/* Full List */}
        {loading ? (
          <div className="space-y-2">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-16 rounded-xl bg-muted/20 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {entries.slice(3).map((entry, idx) => (
              <motion.div
                key={entry.user_id}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.02 * idx, type: 'spring', stiffness: 300, damping: 35 }}
              >
                <div className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                  entry.user_id === profile?.user_id ? 'border-primary/40' : getRankBorder(entry.rank)
                }`}
                  style={{
                    background: entry.user_id === profile?.user_id
                      ? 'oklch(0.65 0.28 270 / 0.08)'
                      : 'oklch(0.16 0.03 250)',
                  }}>
                  <div className="w-8 text-center">{getRankDisplay(entry.rank)}</div>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-primary-foreground flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270 / 0.6), oklch(0.55 0.28 285 / 0.6))' }}>
                    {getInitials(entry.username)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{entry.username}
                      {entry.user_id === profile?.user_id && <span className="ml-1 text-xs text-primary">(you)</span>}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {formatPlaytime(entry.playtime_seconds)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground font-mono">{entry.total_score.toLocaleString()}</p>
                    <p className="text-xs text-primary flex items-center justify-end gap-1">
                      <Coins className="w-3 h-3" /> {formatCoins(entry.rayy_coins)}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
            {entries.length === 0 && (
              <div className="text-center py-12">
                <Trophy className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground">No players yet. Be the first!</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}

function PodiumCard({ entry, height, labelColor, crown = false }: {
  entry: LeaderboardEntry;
  height: string;
  labelColor: string;
  crown?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-2 flex-1">
      {crown && <Crown className="w-6 h-6 text-yellow-400" />}
      <div className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold text-primary-foreground border-2"
        style={{
          background: 'linear-gradient(135deg, oklch(0.65 0.28 270 / 0.8), oklch(0.55 0.28 285 / 0.8))',
          borderColor: crown ? 'oklch(0.85 0.2 85)' : 'oklch(0.55 0.1 270)',
          boxShadow: crown ? '0 0 16px oklch(0.85 0.2 85 / 0.5)' : 'none'
        }}>
        {getInitials(entry.username)}
      </div>
      <div className={`w-full rounded-t-xl flex flex-col items-center justify-end pb-2 ${height}`}
        style={{ background: 'oklch(0.18 0.035 250)' }}>
        <span className={`text-xs font-bold ${labelColor} font-mono`}>{entry.total_score.toLocaleString()}</span>
      </div>
      <p className="text-xs text-muted-foreground text-center truncate w-full px-1">{entry.username}</p>
    </div>
  );
}
