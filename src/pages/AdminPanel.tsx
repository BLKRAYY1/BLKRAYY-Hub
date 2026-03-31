import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck, Users, BarChart2, Settings, FileText,
  ArrowLeft, Ban, CheckCircle, Coins, RefreshCw, Plus, Trash2,
  AlertTriangle, Activity, Gamepad2, TrendingUp, Search,
  X, Eye, Crown, Clock, ChevronDown, ChevronUp, Zap,
  Bell, Edit3, Save, RotateCcw, UserX, UserCheck, Flame,
  DollarSign, Hash, MessageSquare, Megaphone, Target,
  VolumeX, Volume2, Ghost, EyeOff, Globe
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { ROUTE_PATHS, formatCoins, formatPlaytime, getInitials } from '@/lib/index';
import type { 
  UserProfile, UpdateLog, AdminStats, SystemSettings, 
  GameResult, Broadcast, Message 
} from '@/lib/index';
import { toast } from 'sonner';

type AdminTab = 'stats' | 'users' | 'settings' | 'logs' | 'chat';

interface RecentActivity {
  id: string;
  type: 'game' | 'signup' | 'reward' | 'purchase' | 'clan';
  username: string;
  detail: string;
  created_at: string;
}

interface UserDetailModal {
  user: UserProfile;
  games: GameResult[];
}

// ─── Custom Tooltip for charts ─────────────────────────────
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3 py-2 rounded-lg border border-border/50 text-xs"
      style={{ background: 'oklch(0.18 0.035 250)', color: 'oklch(0.92 0.01 270)' }}>
      <p className="text-muted-foreground mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="font-bold" style={{ color: p.color || (i === 0 ? 'oklch(0.65 0.28 270)' : 'oklch(0.72 0.22 190)') }}>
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
  const [userFilter, setUserFilter] = useState<'all' | 'banned' | 'active' | 'muted' | 'shadow'>('all');
  const [updateLogs, setUpdateLogs] = useState<UpdateLog[]>([]);
  const [systemSettings, setSystemSettings] = useState<Record<string, string>>({});
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [chartData, setChartData] = useState<{ day: string; games: number; coins: number }[]>([]);
  const [gameBreakdown, setGameBreakdown] = useState<{ name: string; count: number; coins: number }[]>([]);
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);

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
    { key: 'economy_multiplier', label: 'Global Economy Multiplier (God Mode)', icon: '👑' },
  ];

  // ── User detail modal ─────────────────────────────────────
  const [userDetail, setUserDetail] = useState<UserDetailModal | null>(null);
  const [loadingUserDetail, setLoadingUserDetail] = useState(false);

  // ── Broadcasts ───────────────────────────────────────────
  const [newBroadcast, setNewBroadcast] = useState('');
  const [broadcastType, setBroadcastType] = useState<Broadcast['type']>('info');
  const [savingBroadcast, setSavingBroadcast] = useState(false);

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

  const fetchBroadcasts = useCallback(async () => {
    const { data } = await supabase.from('broadcasts').select('*').order('created_at', { ascending: false });
    if (data) setBroadcasts(data as Broadcast[]);
  }, []);

  const fetchChatMessages = useCallback(async () => {
    const { data } = await supabase.from('messages').select('*').order('created_at', { ascending: false }).limit(50);
    if (data) setMessages(data as Message[]);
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
    fetchBroadcasts();
    fetchChatMessages();
  }, []);

  // Real-time updates
  useEffect(() => {
    const channel = supabase.channel('admin_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'game_results' }, () => {
        fetchStats(); fetchRecentActivity(); fetchChartData(); fetchGameBreakdown();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        fetchStats(); fetchUsers();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'broadcasts' }, () => {
        fetchBroadcasts();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => {
        fetchChatMessages();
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
    if (userFilter === 'muted') list = list.filter((u) => u.is_muted);
    if (userFilter === 'shadow') list = list.filter((u) => u.is_shadow_banned);
    setFilteredUsers(list);
  }, [users, userSearch, userFilter]);

  // ─────────────────────────────────────────────────────────
  // ACTIONS
  // ─────────────────────────────────────────────────────────
  const toggleBan = async (userId: string, current: boolean) => {
    const { error } = await supabase.from('profiles').update({ is_banned: !current }).eq('user_id', userId);
    if (!error) {
      setUsers(u => u.map(x => x.user_id === userId ? { ...x, is_banned: !current } : x));
      toast.success(current ? 'Unbanned' : 'Banned');
    }
  };

  const toggleMute = async (userId: string, current: boolean) => {
    const { error } = await supabase.from('profiles').update({ is_muted: !current }).eq('user_id', userId);
    if (!error) {
      setUsers(u => u.map(x => x.user_id === userId ? { ...x, is_muted: !current } : x));
      toast.success(current ? 'Unmuted' : 'Muted');
    }
  };

  const toggleShadowBan = async (userId: string, current: boolean) => {
    const { error } = await supabase.from('profiles').update({ is_shadow_banned: !current }).eq('user_id', userId);
    if (!error) {
      setUsers(u => u.map(x => x.user_id === userId ? { ...x, is_shadow_banned: !current } : x));
      toast.success(current ? 'Shadow-ban lifted' : 'Shadow-banned');
    }
  };

  const adjustCurrency = async () => {
    if (!adjustUserId || !adjustAmount || !profile) return;
    const amount = parseFloat(adjustAmount);
    const targetUser = users.find(u => u.user_id === adjustUserId);
    if (!targetUser || isNaN(amount)) return;
    const newBal = Number(targetUser.rayy_coins) + amount;
    const { error } = await supabase.from('profiles').update({ rayy_coins: newBal }).eq('user_id', adjustUserId);
    if (!error) {
      await supabase.from('currency_transactions').insert({ user_id: adjustUserId, amount, type: 'admin_adjust', description: adjustReason || 'Admin adjust' });
      fetchUsers(); fetchStats();
      setAdjustUserId(''); setAdjustAmount(''); setAdjustReason('');
      toast.success('Adjusted');
    }
  };

  const postBroadcast = async () => {
    if (!newBroadcast) return;
    setSavingBroadcast(true);
    const { error } = await supabase.from('broadcasts').insert({ message: newBroadcast, type: broadcastType });
    if (!error) {
      setNewBroadcast('');
      toast.success('Broadcast live!');
    }
    setSavingBroadcast(false);
  };

  const deleteBroadcast = async (id: string) => {
    await supabase.from('broadcasts').delete().eq('id', id);
    toast.success('Broadcast removed');
  };

  const saveSettings = async () => {
    setSavingSettings(true);
    for (const key in editingSettings) {
      if (editingSettings[key] !== systemSettings[key]) {
        await supabase.from('system_settings').upsert({ key, value: editingSettings[key] });
      }
    }
    await fetchSystemSettings();
    setSettingsChanged(false);
    setSavingSettings(false);
    toast.success('Settings saved');
  };

  const deleteChatMessage = async (id: string) => {
    await supabase.from('messages').delete().eq('id', id);
    toast.success('Message deleted');
  };

  const wipeChat = async () => {
    if (!confirm('Wipe ALL chat messages?')) return;
    await supabase.from('messages').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    toast.success('Chat wiped');
  };

  // ─────────────────────────────────────────────────────────
  // UI HELPERS
  // ─────────────────────────────────────────────────────────
  const isMaintenance = systemSettings['maintenance_mode'] === 'true';

  const tabs: { key: AdminTab; icon: React.ReactNode; label: string }[] = [
    { key: 'stats', icon: <BarChart2 className="w-4 h-4" />, label: 'Stats' },
    { key: 'users', icon: <Users className="w-4 h-4" />, label: 'Users' },
    { key: 'chat', icon: <MessageSquare className="w-4 h-4" />, label: 'Chat' },
    { key: 'settings', icon: <Settings className="w-4 h-4" />, label: 'System' },
    { key: 'logs', icon: <FileText className="w-4 h-4" />, label: 'Logs' },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-40 px-4 py-3 flex items-center justify-between border-b border-border/50"
        style={{ background: 'oklch(0.12 0.025 250 / 0.97)', backdropFilter: 'blur(14px)' }}>
        <div className="flex items-center gap-2.5">
          <button onClick={() => navigate(ROUTE_PATHS.DASHBOARD)}
            className="w-8 h-8 rounded-lg bg-muted/30 border border-border/40 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-sm font-bold text-foreground leading-none" style={{ fontFamily: 'Rajdhani, sans-serif' }}>ADMIN PANEL</p>
            <p className="text-[10px] text-accent leading-none">Owner Control Center</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isMaintenance && <span className="px-2 py-0.5 rounded-full bg-destructive/10 border border-destructive/30 text-[9px] text-destructive font-bold">MAINTENANCE</span>}
          <button onClick={() => { fetchStats(); fetchUsers(); toast.success('Refreshed'); }}
            className="w-8 h-8 rounded-lg bg-muted/30 border border-border/40 flex items-center justify-center text-muted-foreground transition-colors">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 pt-3 pb-1">
        <div className="flex gap-1 p-1 rounded-xl bg-muted/20 border border-border/30 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex-1 min-w-[64px] flex flex-col items-center gap-0.5 py-2 rounded-lg text-[10px] font-semibold transition-all ${
                activeTab === tab.key ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted-foreground'
              }`}>
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 p-4 pb-12 space-y-4 overflow-y-auto">
        <AnimatePresence mode="wait">
          
          {/* STATS */}
          {activeTab === 'stats' && (
            <motion.div key="stats" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <KpiCard icon={<Users className="w-4 h-4" />} label="Users" value={String(stats?.total_users ?? 0)} color="primary" />
                <KpiCard icon={<Activity className="w-4 h-4" />} label="Active" value={String(stats?.active_users_today ?? 0)} color="accent" />
                <KpiCard icon={<Gamepad2 className="w-4 h-4" />} label="Games" value={(stats?.total_games_played ?? 0).toLocaleString()} color="primary" />
                <KpiCard icon={<Coins className="w-4 h-4" />} label="Economy" value={formatCoins(stats?.total_coins_in_circulation ?? 0)} color="accent" />
              </div>

              <SectionCard title="Game Performance" icon={<BarChart2 className="w-4 h-4 text-primary" />}>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={gameBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.28 0.045 250 / 0.4)" />
                      <XAxis dataKey="name" tick={{ fill: 'oklch(0.58 0.02 270)', fontSize: 10 }} axisLine={false} />
                      <YAxis tick={{ fill: 'oklch(0.58 0.02 270)', fontSize: 10 }} axisLine={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="coins" name="Coins Earned" fill="oklch(0.72 0.22 190)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </SectionCard>

              <SectionCard title="Recent Live Activity" icon={<Activity className="w-4 h-4 text-accent" />}>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {recentActivity.map(a => (
                    <div key={a.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/10 border border-border/20">
                      <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center text-[10px]">
                        {a.type === 'game' ? '🎮' : '🎁'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-bold text-foreground truncate">{a.username}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{a.detail}</p>
                      </div>
                      <span className="text-[9px] text-muted-foreground">{timeAgo(a.created_at)}</span>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </motion.div>
          )}

          {/* USERS */}
          {activeTab === 'users' && (
            <motion.div key="users" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input value={userSearch} onChange={e => setUserSearch(e.target.value)} placeholder="Search users..."
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-muted/30 border border-border text-sm" />
                </div>
                <div className="flex gap-1 overflow-x-auto no-scrollbar">
                  {['all', 'active', 'banned', 'muted', 'shadow'].map(f => (
                    <button key={f} onClick={() => setUserFilter(f as any)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold capitalize whitespace-nowrap ${
                        userFilter === f ? 'bg-primary text-primary-foreground' : 'bg-muted/30 text-muted-foreground'
                      }`}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {filteredUsers.map(u => (
                  <div key={u.user_id} className="p-3 rounded-xl border border-border/30 bg-muted/10 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center text-xs font-bold text-accent">
                        {getInitials(u.username)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-bold truncate">{u.username}</p>
                          {u.role === 'owner' && <Crown className="w-3 h-3 text-accent" />}
                        </div>
                        <p className="text-[10px] text-muted-foreground">{u.rayy_coins} 🪙 · {u.total_score} pts</p>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => toggleMute(u.user_id, u.is_muted)} title="Mute"
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${u.is_muted ? 'bg-destructive/20 text-destructive' : 'bg-muted/30 text-muted-foreground'}`}>
                          {u.is_muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        </button>
                        <button onClick={() => toggleShadowBan(u.user_id, u.is_shadow_banned)} title="Shadow Ban"
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${u.is_shadow_banned ? 'bg-accent/20 text-accent' : 'bg-muted/30 text-muted-foreground'}`}>
                          {u.is_shadow_banned ? <EyeOff className="w-3.5 h-3.5" /> : <Ghost className="w-3.5 h-3.5" />}
                        </button>
                        <button onClick={() => toggleBan(u.user_id, u.is_banned)} title="Ban"
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${u.is_banned ? 'bg-destructive text-destructive-foreground' : 'bg-muted/30 text-muted-foreground'}`}>
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* CHAT MODERATION */}
          {activeTab === 'chat' && (
            <motion.div key="chat" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2"><MessageSquare className="w-4 h-4 text-accent" /> Live Chat Moderation</h3>
                <button onClick={wipeChat} className="text-[10px] font-bold text-destructive hover:underline flex items-center gap-1">
                  <Trash2 className="w-3 h-3" /> WIPE CHAT
                </button>
              </div>
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {messages.map(m => (
                  <div key={m.id} className="p-2.5 rounded-lg border border-border/20 bg-muted/5 flex items-start gap-3 group">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[11px] font-bold text-primary">{m.username}</span>
                        <span className="text-[9px] text-muted-foreground">{timeAgo(m.created_at)}</span>
                      </div>
                      <p className="text-xs text-foreground/90 break-words">{m.content}</p>
                    </div>
                    <button onClick={() => deleteChatMessage(m.id)} className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md bg-destructive/10 text-destructive transition-all">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* SETTINGS */}
          {activeTab === 'settings' && (
            <motion.div key="settings" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              
              <SectionCard title="God Mode & Economy" icon={<Crown className="w-4 h-4 text-accent" />} 
                action={settingsChanged && <button onClick={saveSettings} className="px-3 py-1 rounded-lg bg-accent text-accent-foreground text-[10px] font-bold">SAVE ALL</button>}>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-accent/5 border border-accent/20">
                    <div>
                      <p className="text-xs font-bold text-accent">Economy Multiplier</p>
                      <p className="text-[10px] text-muted-foreground">Boosts all coin earnings globally</p>
                    </div>
                    <input type="number" step="0.1" min="0.1" max="10" 
                      value={editingSettings['economy_multiplier'] || '1.0'}
                      onChange={e => { setEditingSettings(p => ({ ...p, economy_multiplier: e.target.value })); setSettingsChanged(true); }}
                      className="w-16 px-2 py-1.5 rounded-lg bg-muted/30 border border-border text-center font-bold text-accent" />
                  </div>

                  <div className="space-y-3">
                    {rewardRateKeys.slice(0, 5).map(r => (
                      <div key={r.key} className="flex items-center justify-between px-1">
                        <span className="text-[11px] text-muted-foreground flex items-center gap-2">{r.icon} {r.label}</span>
                        <input type="number" step="0.1" value={editingSettings[r.key] || ''}
                          onChange={e => { setEditingSettings(p => ({ ...p, [r.key]: e.target.value })); setSettingsChanged(true); }}
                          className="w-16 px-2 py-1 rounded-md bg-muted/30 border border-border text-right text-[11px] font-mono" />
                      </div>
                    ))}
                  </div>
                </div>
              </SectionCard>

              <SectionCard title="Live Broadcast Banner" icon={<Megaphone className="w-4 h-4 text-primary" />}>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <select value={broadcastType} onChange={e => setBroadcastType(e.target.value as any)}
                      className="px-2 py-2 rounded-xl bg-muted/30 border border-border text-[11px] font-bold">
                      <option value="info">INFO</option>
                      <option value="warning">WARN</option>
                      <option value="error">ALERT</option>
                      <option value="success">PROMO</option>
                    </select>
                    <input value={newBroadcast} onChange={e => setNewBroadcast(e.target.value)} placeholder="Type a broadcast message..."
                      className="flex-1 px-3 py-2 rounded-xl bg-muted/30 border border-border text-xs" />
                    <button onClick={postBroadcast} disabled={!newBroadcast || savingBroadcast}
                      className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-[11px] disabled:opacity-40">
                      PUSH
                    </button>
                  </div>
                  <div className="space-y-2">
                    {broadcasts.map(b => (
                      <div key={b.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/10 border border-border/20">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            b.type === 'error' ? 'bg-destructive' : b.type === 'warning' ? 'bg-accent' : 'bg-primary'
                          }`} />
                          <p className="text-[10px] truncate">{b.message}</p>
                        </div>
                        <button onClick={() => deleteBroadcast(b.id)} className="text-muted-foreground hover:text-destructive">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </SectionCard>

              <SectionCard title="System Controls" icon={<Settings className="w-4 h-4 text-muted-foreground" />}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold">Maintenance Mode</p>
                    <p className="text-[10px] text-muted-foreground">Blocks access for everyone except owners</p>
                  </div>
                  <button onClick={async () => {
                    const next = isMaintenance ? 'false' : 'true';
                    await supabase.from('system_settings').upsert({ key: 'maintenance_mode', value: next });
                    fetchSystemSettings();
                    toast.success(isMaintenance ? 'Maintenance OFF' : 'Maintenance ON');
                  }}
                    className={`w-12 h-6 rounded-full relative transition-all ${isMaintenance ? 'bg-destructive' : 'bg-muted'}`}>
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isMaintenance ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>
              </SectionCard>

            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}

// ── Components ─────────────────────────────────────────────

function KpiCard({ icon, label, value, color }: { icon: any; label: string; value: string; color: 'primary' | 'accent' }) {
  return (
    <div className="p-4 rounded-2xl border border-border/30 bg-muted/10 space-y-2">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color === 'primary' ? 'bg-primary/10 text-primary' : 'bg-accent/10 text-accent'}`}>
        {icon}
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{label}</p>
        <p className="text-lg font-bold text-foreground leading-tight">{value}</p>
      </div>
    </div>
  );
}

function SectionCard({ title, icon, children, action }: { title: string; icon: any; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="p-4 rounded-2xl border border-border/30 bg-muted/5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="text-xs font-bold uppercase tracking-wide text-foreground/80">{title}</h3>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function timeAgo(date: string) {
  const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}
