import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck, Users, BarChart2, Settings, FileText,
  ArrowLeft, Ban, CheckCircle, Coins, RefreshCw, Plus, Trash2,
  AlertTriangle, Activity, Gamepad2, TrendingUp, Search,
  X, Eye, Crown, Clock, ChevronDown, ChevronUp, Zap,
  Bell, Edit3, Save, RotateCcw, UserX, UserCheck, Flame,
  DollarSign, Hash
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { ROUTE_PATHS, formatCoins, formatPlaytime, getInitials } from '@/lib/index';
import type { UserProfile, UpdateLog, AdminStats, SystemSettings, GameResult } from '@/lib/index';
import { toast } from 'sonner';

type AdminTab = 'stats' | 'users' | 'settings' | 'logs';

interface RecentActivity {
  id: string;
  type: 'game' | 'signup' | 'reward';
  username: string;
  detail: string;
  created_at: string;
}

interface UserDetailModal {
  user: UserProfile;
  games: GameResult[];
}

// ─── Custom Tooltip for charts ─────────────────────────────
const ChartTooltip = ({ active, payload, label }: {
  active?: boolean;
  payload?: { value: number; name: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3 py-2 rounded-lg border border-border/50 text-xs"
      style={{ background: 'oklch(0.18 0.035 250)', color: 'oklch(0.92 0.01 270)' }}>
      <p className="text-muted-foreground mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="font-bold" style={{ color: i === 0 ? 'oklch(0.65 0.28 270)' : 'oklch(0.72 0.22 190)' }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
        </p>
      ))}
    </div>
  );
};

export default function AdminPanel() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('stats');

  // ── Data states ──────────────────────────────────────────
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'banned' | 'active'>('all');
  const [updateLogs, setUpdateLogs] = useState<UpdateLog[]>([]);
  const [systemSettings, setSystemSettings] = useState<Record<string, string>>({});
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [chartData, setChartData] = useState<{ day: string; games: number; coins: number }[]>([]);
  const [gameBreakdown, setGameBreakdown] = useState<{ name: string; count: number; coins: number }[]>([]);

  // ── Loading states ────────────────────────────────────────
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [savingLog, setSavingLog] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // ── Log form ─────────────────────────────────────────────
  const [logTitle, setLogTitle] = useState('');
  const [logContent, setLogContent] = useState('');
  const [logVersion, setLogVersion] = useState('');
  const [editingLogId, setEditingLogId] = useState<string | null>(null);

  // ── Coin adjust ───────────────────────────────────────────
  const [adjustUserId, setAdjustUserId] = useState('');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  // ── Settings editing ──────────────────────────────────────
  const [editingSettings, setEditingSettings] = useState<Record<string, string>>({});
  const [settingsChanged, setSettingsChanged] = useState(false);

  // ── Reward rates fields ───────────────────────────────────
  const rewardRateKeys = [
    { key: 'tap_speed_coins_per_tap', label: 'Tap Speed (coins/tap)', icon: '👆' },
    { key: 'reaction_coins_multiplier', label: 'Reaction Multiplier', icon: '⚡' },
    { key: 'daily_reward_base', label: 'Daily Reward Base', icon: '🎁' },
    { key: 'daily_reward_streak_bonus', label: 'Streak Bonus/Day', icon: '🔥' },
    { key: 'signup_bonus', label: 'Signup Bonus', icon: '🎉' },
  ];

  // ── User detail modal ─────────────────────────────────────
  const [userDetail, setUserDetail] = useState<UserDetailModal | null>(null);
  const [loadingUserDetail, setLoadingUserDetail] = useState(false);

  // ── Announcement ─────────────────────────────────────────
  const [announcement, setAnnouncement] = useState('');
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);

  // ─────────────────────────────────────────────────────────
  // FETCH FUNCTIONS
  // ─────────────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    setLoadingStats(true);
    const today = new Date().toISOString().split('T')[0];
    const [usersRes, gamesRes, bannedRes, activeTodayRes] = await Promise.all([
      supabase.from('profiles').select('user_id, rayy_coins', { count: 'exact' }),
      supabase.from('game_results').select('id', { count: 'exact' }),
      supabase.from('profiles').select('user_id', { count: 'exact' }).eq('is_banned', true),
      supabase.from('game_results').select('user_id', { count: 'exact' }).gte('created_at', today),
    ]);
    const totalCoins = usersRes.data?.reduce((s, u) => s + Number(u.rayy_coins || 0), 0) ?? 0;
    setStats({
      total_users: usersRes.count ?? 0,
      active_users_today: activeTodayRes.count ?? 0,
      total_games_played: gamesRes.count ?? 0,
      total_coins_in_circulation: totalCoins,
      banned_users: bannedRes.count ?? 0,
    });
    setLoadingStats(false);
  }, []);

  const fetchChartData = useCallback(async () => {
    const days: { day: string; games: number; coins: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const start = d.toISOString().split('T')[0];
      const end = new Date(d.getTime() + 86400000).toISOString().split('T')[0];
      const { data } = await supabase
        .from('game_results')
        .select('coins_earned')
        .gte('created_at', start)
        .lt('created_at', end);
      days.push({
        day: d.toLocaleDateString('en', { weekday: 'short' }),
        games: data?.length ?? 0,
        coins: Math.round(data?.reduce((s, r) => s + Number(r.coins_earned), 0) ?? 0),
      });
    }
    setChartData(days);
  }, []);

  const fetchGameBreakdown = useCallback(async () => {
    const [tapRes, reactRes] = await Promise.all([
      supabase.from('game_results').select('coins_earned', { count: 'exact' }).eq('game_type', 'tap_speed'),
      supabase.from('game_results').select('coins_earned', { count: 'exact' }).eq('game_type', 'reaction_timing'),
    ]);
    setGameBreakdown([
      {
        name: 'Tap Speed',
        count: tapRes.count ?? 0,
        coins: Math.round(tapRes.data?.reduce((s, r) => s + Number(r.coins_earned), 0) ?? 0),
      },
      {
        name: 'Reaction',
        count: reactRes.count ?? 0,
        coins: Math.round(reactRes.data?.reduce((s, r) => s + Number(r.coins_earned), 0) ?? 0),
      },
    ]);
  }, []);

  const fetchRecentActivity = useCallback(async () => {
    const { data: games } = await supabase
      .from('game_results')
      .select('id, user_id, game_type, score, coins_earned, created_at')
      .order('created_at', { ascending: false })
      .limit(10);

    const { data: rewards } = await supabase
      .from('daily_rewards')
      .select('id, user_id, streak_count, coins_awarded, created_at')
      .order('created_at', { ascending: false })
      .limit(5);

    const { data: profilesData } = await supabase
      .from('profiles')
      .select('user_id, username');

    const lookup: Record<string, string> = {};
    profilesData?.forEach((p) => { lookup[p.user_id] = p.username; });

    const activity: RecentActivity[] = [];
    games?.forEach((g) => {
      activity.push({
        id: g.id,
        type: 'game',
        username: lookup[g.user_id] ?? 'Unknown',
        detail: `${g.game_type === 'tap_speed' ? '👆 Tap Speed' : '⚡ Reaction'} — score ${g.score} (+${Math.round(g.coins_earned)}🪙)`,
        created_at: g.created_at,
      });
    });
    rewards?.forEach((r) => {
      activity.push({
        id: r.id,
        type: 'reward',
        username: lookup[r.user_id] ?? 'Unknown',
        detail: `🔥 Day ${r.streak_count} streak (+${Math.round(r.coins_awarded)}🪙)`,
        created_at: r.created_at,
      });
    });
    activity.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    setRecentActivity(activity.slice(0, 12));
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('total_score', { ascending: false });
    if (data) setUsers(data as UserProfile[]);
    setLoadingUsers(false);
  }, []);

  const fetchUpdateLogs = useCallback(async () => {
    const { data } = await supabase
      .from('update_logs').select('*').order('created_at', { ascending: false });
    if (data) setUpdateLogs(data as UpdateLog[]);
  }, []);

  const fetchSystemSettings = useCallback(async () => {
    const { data } = await supabase.from('system_settings').select('*');
    if (data) {
      const map: Record<string, string> = {};
      (data as SystemSettings[]).forEach((s) => { map[s.key] = s.value; });
      setSystemSettings(map);
      setEditingSettings(map);
    }
  }, []);

  // ─────────────────────────────────────────────────────────
  // INITIAL LOAD
  // ─────────────────────────────────────────────────────────
  useEffect(() => {
    fetchStats();
    fetchChartData();
    fetchGameBreakdown();
    fetchRecentActivity();
    fetchUsers();
    fetchUpdateLogs();
    fetchSystemSettings();
  }, []);

  // Real-time updates
  useEffect(() => {
    const channel = supabase.channel('admin_realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'game_results' }, () => {
        fetchStats();
        fetchRecentActivity();
        fetchChartData();
        fetchGameBreakdown();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'profiles' }, () => {
        fetchStats();
        fetchUsers();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // ─────────────────────────────────────────────────────────
  // USER FILTER
  // ─────────────────────────────────────────────────────────
  useEffect(() => {
    let list = [...users];
    if (userSearch) list = list.filter((u) => u.username.toLowerCase().includes(userSearch.toLowerCase()));
    if (userFilter === 'banned') list = list.filter((u) => u.is_banned);
    if (userFilter === 'active') list = list.filter((u) => !u.is_banned && u.role !== 'owner');
    setFilteredUsers(list);
  }, [users, userSearch, userFilter]);

  // ─────────────────────────────────────────────────────────
  // ACTIONS
  // ─────────────────────────────────────────────────────────
  const toggleBan = async (userId: string, currentBanned: boolean) => {
    const { error } = await supabase.from('profiles').update({ is_banned: !currentBanned }).eq('user_id', userId);
    if (!error) {
      setUsers((prev) => prev.map((u) => u.user_id === userId ? { ...u, is_banned: !currentBanned } : u));
      if (userDetail?.user.user_id === userId) {
        setUserDetail((prev) => prev ? { ...prev, user: { ...prev.user, is_banned: !currentBanned } } : null);
      }
      toast.success(currentBanned ? '✅ User unbanned' : '🚫 User banned');
      fetchStats();
    } else {
      toast.error('Action failed');
    }
  };

  const resetUserScore = async (userId: string, username: string) => {
    const { error } = await supabase.from('profiles').update({ total_score: 0 }).eq('user_id', userId);
    if (!error) {
      setUsers((prev) => prev.map((u) => u.user_id === userId ? { ...u, total_score: 0 } : u));
      toast.success(`Score reset for ${username}`);
    }
  };

  const adjustCurrency = async () => {
    if (!adjustUserId || !adjustAmount || !profile) return;
    const amount = parseFloat(adjustAmount);
    if (isNaN(amount)) { toast.error('Invalid amount'); return; }
    const targetUser = users.find((u) => u.user_id === adjustUserId);
    if (!targetUser) { toast.error('User not found'); return; }
    const newBalance = Number(targetUser.rayy_coins) + amount;
    if (newBalance < 0) { toast.error('Balance cannot go negative'); return; }
    const { error } = await supabase.from('profiles').update({ rayy_coins: newBalance }).eq('user_id', adjustUserId);
    if (!error) {
      await supabase.from('currency_transactions').insert({
        user_id: adjustUserId,
        amount,
        type: 'admin_adjust',
        description: adjustReason || `Admin adjustment by ${profile.username}`,
      });
      setUsers((prev) => prev.map((u) => u.user_id === adjustUserId ? { ...u, rayy_coins: newBalance } : u));
      toast.success(`${amount > 0 ? '+' : ''}${amount} coins → ${targetUser.username}`);
      setAdjustUserId(''); setAdjustAmount(''); setAdjustReason('');
      fetchStats();
    } else { toast.error('Failed to adjust'); }
  };

  const openUserDetail = async (user: UserProfile) => {
    setLoadingUserDetail(true);
    setUserDetail({ user, games: [] });
    const { data } = await supabase
      .from('game_results').select('*').eq('user_id', user.user_id)
      .order('created_at', { ascending: false }).limit(10);
    setUserDetail({ user, games: (data as GameResult[]) ?? [] });
    setLoadingUserDetail(false);
  };

  const toggleMaintenance = async () => {
    const current = systemSettings['maintenance_mode'] === 'true';
    const newVal = (!current).toString();
    const { error } = await supabase.from('system_settings')
      .upsert({ key: 'maintenance_mode', value: newVal }, { onConflict: 'key' });
    if (!error) {
      setSystemSettings((p) => ({ ...p, maintenance_mode: newVal }));
      setEditingSettings((p) => ({ ...p, maintenance_mode: newVal }));
      toast.success(current ? '✅ Maintenance OFF' : '⚠️ Maintenance ON');
    }
  };

  const saveRewardRates = async () => {
    setSavingSettings(true);
    const toSave = rewardRateKeys.filter((r) => editingSettings[r.key] !== systemSettings[r.key]);
    for (const r of toSave) {
      await supabase.from('system_settings')
        .upsert({ key: r.key, value: editingSettings[r.key] }, { onConflict: 'key' });
    }
    await fetchSystemSettings();
    setSettingsChanged(false);
    setSavingSettings(false);
    toast.success('⚙️ Reward rates updated!');
  };

  const postAnnouncement = async () => {
    if (!announcement || !profile) return;
    setSavingAnnouncement(true);
    const { error } = await supabase.from('update_logs').insert({
      title: '📢 Announcement',
      content: announcement,
      version: 'announcement',
      created_by: profile.username,
    });
    if (!error) {
      toast.success('Announcement broadcast!');
      setAnnouncement('');
      fetchUpdateLogs();
    }
    setSavingAnnouncement(false);
  };

  const saveUpdateLog = async () => {
    if (!logTitle || !logContent || !logVersion || !profile) return;
    setSavingLog(true);
    if (editingLogId) {
      await supabase.from('update_logs')
        .update({ title: logTitle, content: logContent, version: logVersion })
        .eq('id', editingLogId);
      toast.success('Log updated!');
      setEditingLogId(null);
    } else {
      await supabase.from('update_logs').insert({
        title: logTitle, content: logContent, version: logVersion, created_by: profile.username,
      });
      toast.success('Update log posted!');
    }
    setLogTitle(''); setLogContent(''); setLogVersion('');
    fetchUpdateLogs();
    setSavingLog(false);
  };

  const startEditLog = (log: UpdateLog) => {
    setEditingLogId(log.id);
    setLogTitle(log.title);
    setLogContent(log.content);
    setLogVersion(log.version);
  };

  const deleteLog = async (id: string) => {
    await supabase.from('update_logs').delete().eq('id', id);
    setUpdateLogs((p) => p.filter((l) => l.id !== id));
    toast.success('Deleted');
  };

  const isMaintenance = systemSettings['maintenance_mode'] === 'true';
  const ownerCount = users.filter((u) => u.role === 'owner').length;

  const tabs: { key: AdminTab; icon: React.ReactNode; label: string }[] = [
    { key: 'stats', icon: <BarChart2 className="w-4 h-4" />, label: 'Stats' },
    { key: 'users', icon: <Users className="w-4 h-4" />, label: 'Users' },
    { key: 'settings', icon: <Settings className="w-4 h-4" />, label: 'System' },
    { key: 'logs', icon: <FileText className="w-4 h-4" />, label: 'Logs' },
  ];

  // ─────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background flex flex-col max-w-lg mx-auto">

      {/* ── Header ── */}
      <div className="sticky top-0 z-40 px-4 py-3 flex items-center justify-between border-b border-border/50"
        style={{ background: 'oklch(0.12 0.025 250 / 0.97)', backdropFilter: 'blur(14px)' }}>
        <div className="flex items-center gap-2.5">
          <button onClick={() => navigate(ROUTE_PATHS.DASHBOARD)}
            className="w-8 h-8 rounded-lg bg-muted/30 border border-border/40 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5">
            <div className="w-7 h-7 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-accent" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground leading-none" style={{ fontFamily: 'Rajdhani, sans-serif' }}>ADMIN PANEL</p>
              <p className="text-[10px] text-accent leading-none">Owner Access</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isMaintenance && (
            <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-destructive/10 border border-destructive/30 text-[10px] text-destructive font-bold">
              <AlertTriangle className="w-3 h-3" /> MAINTENANCE
            </span>
          )}
          <button onClick={() => { fetchStats(); fetchRecentActivity(); fetchUsers(); toast.success('Refreshed'); }}
            className="w-8 h-8 rounded-lg bg-muted/30 border border-border/40 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="px-4 pt-3 pb-1">
        <div className="flex gap-1 p-1 rounded-xl bg-muted/20 border border-border/30">
          {tabs.map((tab) => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2 rounded-lg text-[11px] font-semibold transition-all duration-200 ${
                activeTab === tab.key
                  ? 'bg-accent text-accent-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}>
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 p-4 pb-8 space-y-4 overflow-y-auto">
        <AnimatePresence mode="wait">

          {/* ══════════════════════════ STATS TAB ══════════════════════════ */}
          {activeTab === 'stats' && (
            <motion.div key="stats" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">

              {/* KPI grid */}
              <div className="grid grid-cols-2 gap-3">
                <KpiCard icon={<Users className="w-4 h-4" />} label="Total Users" value={loadingStats ? '...' : String(stats?.total_users ?? 0)} sub={`${ownerCount} owner`} color="primary" />
                <KpiCard icon={<Activity className="w-4 h-4" />} label="Active Today" value={loadingStats ? '...' : String(stats?.active_users_today ?? 0)} sub="played games" color="accent" />
                <KpiCard icon={<Gamepad2 className="w-4 h-4" />} label="Games Played" value={loadingStats ? '...' : (stats?.total_games_played ?? 0).toLocaleString()} sub="all time" color="primary" />
                <KpiCard icon={<Coins className="w-4 h-4" />} label="Coins Circulating" value={loadingStats ? '...' : formatCoins(stats?.total_coins_in_circulation ?? 0)} sub="RAYY" color="accent" />
              </div>

              {/* Banned alert */}
              {(stats?.banned_users ?? 0) > 0 && (
                <div className="flex items-center gap-2 p-3 rounded-xl border border-destructive/30 bg-destructive/5 cursor-pointer"
                  onClick={() => { setActiveTab('users'); setUserFilter('banned'); }}>
                  <UserX className="w-4 h-4 text-destructive flex-shrink-0" />
                  <span className="text-sm text-destructive font-semibold">{stats?.banned_users} banned user{(stats?.banned_users ?? 0) > 1 ? 's' : ''}</span>
                  <ChevronDown className="w-4 h-4 text-destructive ml-auto" />
                </div>
              )}

              {/* 7-day games chart */}
              <SectionCard title="Games Last 7 Days" icon={<BarChart2 className="w-4 h-4 text-primary" />}>
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                      <defs>
                        <linearGradient id="gGames" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="oklch(0.65 0.28 270)" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="oklch(0.65 0.28 270)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.28 0.045 250 / 0.4)" />
                      <XAxis dataKey="day" tick={{ fill: 'oklch(0.58 0.02 270)', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: 'oklch(0.58 0.02 270)', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Area type="monotone" dataKey="games" name="Games" stroke="oklch(0.65 0.28 270)" fill="url(#gGames)" strokeWidth={2} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </SectionCard>

              {/* 7-day coins chart */}
              <SectionCard title="Coins Earned Last 7 Days" icon={<TrendingUp className="w-4 h-4 text-accent" />}>
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.28 0.045 250 / 0.4)" />
                      <XAxis dataKey="day" tick={{ fill: 'oklch(0.58 0.02 270)', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: 'oklch(0.58 0.02 270)', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="coins" name="Coins" fill="oklch(0.72 0.22 190 / 0.7)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </SectionCard>

              {/* Game breakdown */}
              <SectionCard title="Game Breakdown" icon={<Gamepad2 className="w-4 h-4 text-primary" />}>
                <div className="space-y-3">
                  {gameBreakdown.map((g) => (
                    <div key={g.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-foreground font-semibold">{g.name === 'Tap Speed' ? '👆' : '⚡'} {g.name}</span>
                        <span className="text-muted-foreground">{g.count} plays · {formatCoins(g.coins)} 🪙</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted/30 overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${gameBreakdown.reduce((s, x) => s + x.count, 0) > 0 ? (g.count / gameBreakdown.reduce((s, x) => s + x.count, 0)) * 100 : 0}%`,
                            background: g.name === 'Tap Speed' ? 'oklch(0.65 0.28 270)' : 'oklch(0.72 0.22 190)',
                          }} />
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>

              {/* Activity feed */}
              <SectionCard title="Live Activity Feed" icon={<Activity className="w-4 h-4 text-accent" />}>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {recentActivity.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-4">No recent activity</p>
                  )}
                  {recentActivity.map((a) => (
                    <div key={a.id} className="flex items-start gap-2.5">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-[10px] ${
                        a.type === 'game' ? 'bg-primary/15' : 'bg-accent/15'
                      }`}>
                        {a.type === 'game' ? '🎮' : '🔥'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-foreground">{a.username}</p>
                        <p className="text-xs text-muted-foreground">{a.detail}</p>
                      </div>
                      <span className="text-[10px] text-muted-foreground/60 flex-shrink-0">
                        {timeAgo(a.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </motion.div>
          )}

          {/* ══════════════════════════ USERS TAB ══════════════════════════ */}
          {activeTab === 'users' && (
            <motion.div key="users" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">

              {/* Currency Adjust */}
              <SectionCard title="Adjust RAYY Coins" icon={<DollarSign className="w-4 h-4 text-primary" />}>
                <div className="space-y-2">
                  <select value={adjustUserId} onChange={(e) => setAdjustUserId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60">
                    <option value="">Select a user…</option>
                    {users.filter((u) => u.role !== 'owner').map((u) => (
                      <option key={u.user_id} value={u.user_id}>{u.username} — {formatCoins(u.rayy_coins)} 🪙</option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <input type="number" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)}
                      placeholder="Amount (e.g. +500 or -100)"
                      className="flex-1 px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60" />
                    <button onClick={adjustCurrency} disabled={!adjustUserId || !adjustAmount}
                      className="px-4 py-2.5 rounded-xl font-bold text-xs text-primary-foreground disabled:opacity-40 transition-all"
                      style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))' }}>
                      Apply
                    </button>
                  </div>
                  <input type="text" value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)}
                    placeholder="Reason (optional)"
                    className="w-full px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60" />
                </div>
              </SectionCard>

              {/* Search + filter */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users…"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60" />
                  {userSearch && (
                    <button onClick={() => setUserSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex gap-1">
                  {(['all', 'active', 'banned'] as const).map((f) => (
                    <button key={f} onClick={() => setUserFilter(f)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                        userFilter === f ? 'bg-primary text-primary-foreground' : 'bg-muted/30 text-muted-foreground hover:text-foreground'
                      }`}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* User count */}
              <p className="text-xs text-muted-foreground px-1">
                Showing <span className="text-foreground font-semibold">{filteredUsers.length}</span> of {users.length} users
              </p>

              {/* Users list */}
              {loadingUsers ? (
                <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-muted/20 animate-pulse" />)}</div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No users found</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredUsers.map((u, idx) => (
                    <motion.div key={u.user_id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.02 }}
                      className={`p-3 rounded-xl border transition-all ${
                        u.is_banned ? 'border-destructive/30 bg-destructive/5' : 'border-border/30'
                      }`}
                      style={u.is_banned ? undefined : { background: 'oklch(0.16 0.03 250)' }}>
                      <div className="flex items-center gap-3">
                        {/* Avatar */}
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-primary-foreground flex-shrink-0"
                          style={{ background: u.role === 'owner' ? 'linear-gradient(135deg, oklch(0.72 0.22 190), oklch(0.62 0.22 200))' : 'linear-gradient(135deg, oklch(0.65 0.28 270 / 0.6), oklch(0.55 0.28 285 / 0.6))' }}>
                          {getInitials(u.username)}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openUserDetail(u)}>
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-bold text-foreground truncate">{u.username}</p>
                            {u.role === 'owner' && <Crown className="w-3 h-3 text-accent flex-shrink-0" />}
                            {u.is_banned && <UserX className="w-3 h-3 text-destructive flex-shrink-0" />}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-muted-foreground">#{u.total_score.toLocaleString()} pts</span>
                            <span className="text-[10px] text-primary font-mono">🪙 {formatCoins(u.rayy_coins)}</span>
                            <span className="text-[10px] text-muted-foreground/60">{formatPlaytime(u.playtime_seconds)}</span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => openUserDetail(u)}
                            className="w-7 h-7 rounded-lg bg-muted/30 border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {u.role !== 'owner' && (
                            <button onClick={() => toggleBan(u.user_id, u.is_banned)}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                                u.is_banned
                                  ? 'bg-accent/10 border border-accent/30 text-accent hover:bg-accent/20'
                                  : 'bg-destructive/10 border border-destructive/30 text-destructive hover:bg-destructive/20'
                              }`}>
                              {u.is_banned ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ══════════════════════════ SETTINGS TAB ══════════════════════════ */}
          {activeTab === 'settings' && (
            <motion.div key="settings" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">

              {/* Maintenance toggle */}
              <SectionCard title="Maintenance Mode" icon={<AlertTriangle className={`w-4 h-4 ${isMaintenance ? 'text-destructive' : 'text-muted-foreground'}`} />}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {isMaintenance ? '⚠️ Currently ACTIVE' : '✅ Currently OFF'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">When ON, only owners can access the app</p>
                  </div>
                  <button onClick={toggleMaintenance}
                    className={`relative w-14 h-7 rounded-full transition-all duration-300 flex-shrink-0 ${
                      isMaintenance ? 'bg-destructive shadow-[0_0_12px_oklch(0.62_0.28_340/0.5)]' : 'bg-muted/40 border border-border'
                    }`}>
                    <div className={`absolute top-1.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300 ${isMaintenance ? 'left-9' : 'left-1.5'}`} />
                  </button>
                </div>
              </SectionCard>

              {/* Reward rates editor */}
              <SectionCard title="Game Reward Rates" icon={<Coins className="w-4 h-4 text-primary" />}
                action={settingsChanged ? (
                  <div className="flex gap-1.5">
                    <button onClick={() => { setEditingSettings(systemSettings); setSettingsChanged(false); }}
                      className="p-1.5 rounded-lg bg-muted/30 text-muted-foreground hover:text-foreground">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={saveRewardRates} disabled={savingSettings}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-primary-foreground disabled:opacity-40"
                      style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))' }}>
                      <Save className="w-3.5 h-3.5" />
                      {savingSettings ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                ) : undefined}>
                <div className="space-y-3">
                  {rewardRateKeys.map((r) => (
                    <div key={r.key} className="flex items-center gap-3">
                      <span className="text-lg flex-shrink-0">{r.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground">{r.label}</p>
                      </div>
                      <input
                        type="number"
                        step="0.1"
                        value={editingSettings[r.key] ?? systemSettings[r.key] ?? ''}
                        onChange={(e) => {
                          setEditingSettings((p) => ({ ...p, [r.key]: e.target.value }));
                          setSettingsChanged(true);
                        }}
                        className="w-20 px-2 py-1.5 rounded-lg bg-muted/30 border border-border text-foreground text-sm text-right font-mono focus:outline-none focus:border-primary/60"
                      />
                    </div>
                  ))}
                  {settingsChanged && (
                    <p className="text-[10px] text-accent flex items-center gap-1">
                      <Zap className="w-3 h-3" /> Unsaved changes — hit Save to apply
                    </p>
                  )}
                </div>
              </SectionCard>

              {/* Quick announcement */}
              <SectionCard title="Broadcast Announcement" icon={<Bell className="w-4 h-4 text-accent" />}>
                <div className="space-y-2">
                  <textarea value={announcement} onChange={(e) => setAnnouncement(e.target.value)}
                    placeholder="Write an announcement for all users…"
                    rows={3}
                    className="w-full px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-accent/60 resize-none" />
                  <button onClick={postAnnouncement} disabled={!announcement || savingAnnouncement}
                    className="w-full py-2.5 rounded-xl font-bold text-sm disabled:opacity-40"
                    style={{ background: 'linear-gradient(135deg, oklch(0.72 0.22 190), oklch(0.62 0.22 200))', color: 'oklch(0.12 0.025 190)' }}>
                    {savingAnnouncement ? 'Broadcasting…' : '📢 Broadcast to All Users'}
                  </button>
                </div>
              </SectionCard>

              {/* Stats summary */}
              <SectionCard title="Platform Summary" icon={<Hash className="w-4 h-4 text-muted-foreground" />}>
                <div className="space-y-2 text-sm">
                  {[
                    { label: 'Total Registered Users', value: String(stats?.total_users ?? '…') },
                    { label: 'Total Games Played', value: String((stats?.total_games_played ?? 0).toLocaleString()) },
                    { label: 'Coins in Circulation', value: formatCoins(stats?.total_coins_in_circulation ?? 0) + ' RAYY' },
                    { label: 'Active Today (played)', value: String(stats?.active_users_today ?? '…') },
                    { label: 'Banned Accounts', value: String(stats?.banned_users ?? '…') },
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between items-center py-1 border-b border-border/20 last:border-0">
                      <span className="text-muted-foreground text-xs">{row.label}</span>
                      <span className="text-foreground font-bold font-mono text-xs">{row.value}</span>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </motion.div>
          )}

          {/* ══════════════════════════ LOGS TAB ══════════════════════════ */}
          {activeTab === 'logs' && (
            <motion.div key="logs" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">

              {/* Create / Edit log */}
              <SectionCard
                title={editingLogId ? 'Edit Log' : 'Create Update Log'}
                icon={<Plus className="w-4 h-4 text-primary" />}
                action={editingLogId ? (
                  <button onClick={() => { setEditingLogId(null); setLogTitle(''); setLogContent(''); setLogVersion(''); }}
                    className="p-1.5 rounded-lg bg-muted/30 text-muted-foreground hover:text-foreground">
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : undefined}>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input value={logTitle} onChange={(e) => setLogTitle(e.target.value)}
                      placeholder="Update title"
                      className="flex-1 px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60" />
                    <input value={logVersion} onChange={(e) => setLogVersion(e.target.value)}
                      placeholder="v1.0"
                      className="w-20 px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60" />
                  </div>
                  <textarea value={logContent} onChange={(e) => setLogContent(e.target.value)}
                    placeholder="Describe what's new or changed…" rows={4}
                    className="w-full px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60 resize-none" />
                  <button onClick={saveUpdateLog} disabled={!logTitle || !logContent || !logVersion || savingLog}
                    className="w-full py-2.5 rounded-xl font-bold text-sm text-primary-foreground disabled:opacity-40"
                    style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))' }}>
                    {savingLog ? 'Posting…' : editingLogId ? '✏️ Save Changes' : '🚀 Post Update Log'}
                  </button>
                </div>
              </SectionCard>

              {/* Logs list */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">{updateLogs.length} total log{updateLogs.length !== 1 ? 's' : ''}</p>
                </div>
                {updateLogs.length === 0 && (
                  <div className="text-center py-10">
                    <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No logs posted yet</p>
                  </div>
                )}
                {updateLogs.map((log, idx) => (
                  <motion.div key={log.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="p-4 rounded-xl border border-border/30"
                    style={{ background: 'oklch(0.16 0.03 250)' }}>
                    <div className="flex items-start gap-2 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-foreground">{log.title}</p>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-mono ${
                            log.version === 'announcement'
                              ? 'bg-accent/10 text-accent border-accent/20'
                              : 'bg-primary/10 text-primary border-primary/20'
                          }`}>
                            {log.version === 'announcement' ? '📢' : `v${log.version}`}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                          by {log.created_by} · {new Date(log.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex gap-1.5 flex-shrink-0">
                        {log.version !== 'announcement' && (
                          <button onClick={() => startEditLog(log)}
                            className="w-7 h-7 rounded-lg bg-muted/30 border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button onClick={() => deleteLog(log.id)}
                          className="w-7 h-7 rounded-lg bg-destructive/10 border border-destructive/20 flex items-center justify-center text-destructive hover:bg-destructive/20">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{log.content}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* ── User Detail Modal ── */}
      <AnimatePresence>
        {userDetail && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center"
            style={{ background: 'oklch(0 0 0 / 0.7)' }}
            onClick={() => setUserDetail(null)}>
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 35 }}
              className="w-full max-w-lg rounded-t-3xl border-t border-border/50 p-5 pb-8 max-h-[85vh] overflow-y-auto"
              style={{ background: 'oklch(0.15 0.03 250)' }}
              onClick={(e) => e.stopPropagation()}>

              {/* Handle */}
              <div className="w-10 h-1 rounded-full bg-border/60 mx-auto mb-5" />

              {/* User header */}
              <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold text-primary-foreground flex-shrink-0"
                  style={{ background: userDetail.user.role === 'owner' ? 'linear-gradient(135deg, oklch(0.72 0.22 190), oklch(0.62 0.22 200))' : 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))' }}>
                  {getInitials(userDetail.user.username)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>{userDetail.user.username}</h3>
                    {userDetail.user.role === 'owner' && <Crown className="w-4 h-4 text-accent" />}
                  </div>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <StatusPill active={!userDetail.user.is_banned} trueLabel="Active" falseLabel="Banned" />
                    <span className="text-xs px-2 py-0.5 rounded-full bg-muted/30 text-muted-foreground border border-border/30 capitalize">{userDetail.user.role}</span>
                  </div>
                </div>
                <button onClick={() => setUserDetail(null)} className="w-8 h-8 rounded-lg bg-muted/30 flex items-center justify-center text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Stats grid */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <StatPill icon={<Crown className="w-3.5 h-3.5" />} label="Total Score" value={userDetail.user.total_score.toLocaleString()} />
                <StatPill icon={<Coins className="w-3.5 h-3.5" />} label="RAYY Coins" value={formatCoins(userDetail.user.rayy_coins)} />
                <StatPill icon={<Clock className="w-3.5 h-3.5" />} label="Playtime" value={formatPlaytime(userDetail.user.playtime_seconds)} />
                <StatPill icon={<Flame className="w-3.5 h-3.5" />} label="Joined" value={new Date(userDetail.user.created_at).toLocaleDateString()} />
              </div>

              {/* Action buttons */}
              {userDetail.user.role !== 'owner' && (
                <div className="flex gap-2 mb-5">
                  <button
                    onClick={() => toggleBan(userDetail.user.user_id, userDetail.user.is_banned)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-sm transition-all ${
                      userDetail.user.is_banned
                        ? 'text-accent-foreground'
                        : 'text-destructive-foreground'
                    }`}
                    style={userDetail.user.is_banned
                      ? { background: 'linear-gradient(135deg, oklch(0.72 0.22 190), oklch(0.62 0.22 200))' }
                      : { background: 'linear-gradient(135deg, oklch(0.62 0.28 340), oklch(0.52 0.28 350))' }}>
                    {userDetail.user.is_banned
                      ? <><UserCheck className="w-4 h-4" /> Unban User</>
                      : <><UserX className="w-4 h-4" /> Ban User</>}
                  </button>
                  <button
                    onClick={() => { resetUserScore(userDetail.user.user_id, userDetail.user.username); }}
                    className="px-4 py-2.5 rounded-xl font-bold text-sm bg-muted/30 border border-border/30 text-muted-foreground hover:text-foreground transition-all">
                    Reset Score
                  </button>
                </div>
              )}

              {/* Recent games */}
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Recent Games</h4>
              {loadingUserDetail ? (
                <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-10 rounded-xl bg-muted/20 animate-pulse" />)}</div>
              ) : userDetail.games.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No games played yet</p>
              ) : (
                <div className="space-y-2">
                  {userDetail.games.map((g) => (
                    <div key={g.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-muted/20 border border-border/20">
                      <div className="flex items-center gap-2">
                        <span>{g.game_type === 'tap_speed' ? '👆' : '⚡'}</span>
                        <div>
                          <p className="text-xs font-semibold text-foreground">{g.game_type === 'tap_speed' ? 'Tap Speed' : 'Reaction'}</p>
                          <p className="text-[10px] text-muted-foreground">{new Date(g.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-foreground font-mono">{g.score.toLocaleString()}</p>
                        <p className="text-[10px] text-accent">+{Math.round(g.coins_earned)}🪙</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────

function SectionCard({
  title, icon, children, action
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/30 overflow-hidden"
      style={{ background: 'oklch(0.16 0.03 250)', boxShadow: '0 2px 12px oklch(0 0 0 / 0.2)' }}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/20">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-xs font-bold text-foreground uppercase tracking-wider" style={{ fontFamily: 'Rajdhani, sans-serif' }}>{title}</span>
        </div>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function KpiCard({ icon, label, value, sub, color }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  color: 'primary' | 'accent';
}) {
  const c = color === 'primary' ? '0.65 0.28 270' : '0.72 0.22 190';
  return (
    <div className={`p-4 rounded-xl border`}
      style={{ background: `oklch(${c} / 0.08)`, borderColor: `oklch(${c} / 0.25)` }}>
      <div className={`flex items-center gap-1.5 mb-2 text-${color}`}>{icon}<span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span></div>
      <p className={`text-2xl font-bold font-mono text-${color}`} style={{ fontFamily: 'Rajdhani, sans-serif' }}>{value}</p>
      <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>
    </div>
  );
}

function StatPill({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="p-2.5 rounded-xl bg-muted/20 border border-border/30">
      <div className="flex items-center gap-1 text-muted-foreground mb-0.5">{icon}<span className="text-[10px]">{label}</span></div>
      <p className="text-sm font-bold text-foreground font-mono">{value}</p>
    </div>
  );
}

function StatusPill({ active, trueLabel, falseLabel }: { active: boolean; trueLabel: string; falseLabel: string }) {
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border font-semibold ${
      active ? 'bg-accent/10 text-accent border-accent/20' : 'bg-destructive/10 text-destructive border-destructive/20'
    }`}>
      {active ? trueLabel : falseLabel}
    </span>
  );
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
