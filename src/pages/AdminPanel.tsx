import React from 'react';
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck, Users, BarChart2, Settings, FileText,
  ArrowLeft, Ban, Check, Coins, RefreshCw, Plus,
  AlertTriangle, Activity, Gamepad2, TrendingUp
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { ROUTE_PATHS, formatCoins } from '@/lib/index';
import type { UserProfile, UpdateLog, AdminStats, SystemSettings } from '@/lib/index';
import { toast } from 'sonner';

type AdminTab = 'stats' | 'users' | 'settings' | 'logs';

export default function AdminPanel() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const getInitialTab = (): AdminTab => {
    if (location.pathname.includes('users')) return 'users';
    if (location.pathname.includes('settings')) return 'settings';
    if (location.pathname.includes('logs')) return 'logs';
    return 'stats';
  };

  const [activeTab, setActiveTab] = useState<AdminTab>(getInitialTab());
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [updateLogs, setUpdateLogs] = useState<UpdateLog[]>([]);
  const [systemSettings, setSystemSettings] = useState<Record<string, string>>({});
  const [loadingUsers, setLoadingUsers] = useState(false);

  // New log form
  const [logTitle, setLogTitle] = useState('');
  const [logContent, setLogContent] = useState('');
  const [logVersion, setLogVersion] = useState('');
  const [savingLog, setSavingLog] = useState(false);

  // Currency adjust
  const [adjustUserId, setAdjustUserId] = useState('');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  useEffect(() => {
    fetchStats();
    fetchUsers();
    fetchUpdateLogs();
    fetchSystemSettings();
  }, []);

  const fetchStats = async () => {
    const [usersRes, gamesRes, bannedRes] = await Promise.all([
      supabase.from('profiles').select('user_id, rayy_coins', { count: 'exact' }),
      supabase.from('game_results').select('id', { count: 'exact' }),
      supabase.from('profiles').select('user_id', { count: 'exact' }).eq('is_banned', true),
    ]);

    const today = new Date().toISOString().split('T')[0];
    const { count: activeCount } = await supabase
      .from('game_results')
      .select('user_id', { count: 'exact', head: false })
      .gte('created_at', today);

    const totalCoins = usersRes.data?.reduce((sum, u) => sum + (u.rayy_coins || 0), 0) ?? 0;

    setStats({
      total_users: usersRes.count ?? 0,
      active_users_today: activeCount ?? 0,
      total_games_played: gamesRes.count ?? 0,
      total_coins_in_circulation: totalCoins,
      banned_users: bannedRes.count ?? 0,
    });
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setUsers(data as UserProfile[]);
    setLoadingUsers(false);
  };

  const fetchUpdateLogs = async () => {
    const { data } = await supabase
      .from('update_logs')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setUpdateLogs(data as UpdateLog[]);
  };

  const fetchSystemSettings = async () => {
    const { data } = await supabase.from('system_settings').select('*');
    if (data) {
      const map: Record<string, string> = {};
      (data as SystemSettings[]).forEach((s) => { map[s.key] = s.value; });
      setSystemSettings(map);
    }
  };

  const toggleBan = async (userId: string, currentBanned: boolean) => {
    const { error } = await supabase
      .from('profiles')
      .update({ is_banned: !currentBanned })
      .eq('user_id', userId);
    if (!error) {
      setUsers((prev) => prev.map((u) => u.user_id === userId ? { ...u, is_banned: !currentBanned } : u));
      toast.success(currentBanned ? 'User unbanned' : 'User banned');
      fetchStats();
    }
  };

  const adjustCurrency = async () => {
    if (!adjustUserId || !adjustAmount || !profile) return;
    const amount = parseInt(adjustAmount);
    if (isNaN(amount)) { toast.error('Invalid amount'); return; }

    const targetUser = users.find((u) => u.user_id === adjustUserId);
    if (!targetUser) { toast.error('User not found'); return; }

    const newBalance = targetUser.rayy_coins + amount;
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
      toast.success(`Adjusted ${amount > 0 ? '+' : ''}${amount} coins for ${targetUser.username}`);
      setAdjustUserId('');
      setAdjustAmount('');
      setAdjustReason('');
      fetchStats();
    } else {
      toast.error('Failed to adjust currency');
    }
  };

  const toggleMaintenance = async () => {
    const current = systemSettings['maintenance_mode'] === 'true';
    const newValue = (!current).toString();
    const { error } = await supabase
      .from('system_settings')
      .upsert({ key: 'maintenance_mode', value: newValue }, { onConflict: 'key' });
    if (!error) {
      setSystemSettings((prev) => ({ ...prev, maintenance_mode: newValue }));
      toast.success(current ? 'Maintenance mode OFF' : 'Maintenance mode ON ⚠️');
    }
  };

  const saveUpdateLog = async () => {
    if (!logTitle || !logContent || !logVersion || !profile) return;
    setSavingLog(true);
    const { error } = await supabase.from('update_logs').insert({
      title: logTitle,
      content: logContent,
      version: logVersion,
      created_by: profile.username,
    });
    if (!error) {
      toast.success('Update log posted!');
      setLogTitle('');
      setLogContent('');
      setLogVersion('');
      fetchUpdateLogs();
    } else {
      toast.error('Failed to save log');
    }
    setSavingLog(false);
  };

  const deleteLog = async (id: string) => {
    await supabase.from('update_logs').delete().eq('id', id);
    setUpdateLogs((prev) => prev.filter((l) => l.id !== id));
    toast.success('Log deleted');
  };

  const isMaintenance = systemSettings['maintenance_mode'] === 'true';

  const tabs: { key: AdminTab; icon: React.ReactNode; label: string }[] = [
    { key: 'stats', icon: <BarChart2 className="w-4 h-4" />, label: 'Stats' },
    { key: 'users', icon: <Users className="w-4 h-4" />, label: 'Users' },
    { key: 'settings', icon: <Settings className="w-4 h-4" />, label: 'System' },
    { key: 'logs', icon: <FileText className="w-4 h-4" />, label: 'Logs' },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-40 px-4 py-3 flex items-center justify-between border-b border-border/50"
        style={{ background: 'oklch(0.12 0.025 250 / 0.95)', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(ROUTE_PATHS.DASHBOARD)} className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-5 h-5 text-accent" />
            <span className="font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>ADMIN PANEL</span>
          </div>
        </div>
        {isMaintenance && (
          <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-destructive/10 border border-destructive/30 text-xs text-destructive">
            <AlertTriangle className="w-3 h-3" /> Maintenance
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="px-4 pt-3">
        <div className="flex gap-1 p-1 rounded-xl bg-muted/20 border border-border/30">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === tab.key ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 p-4 space-y-4">
        {/* STATS TAB */}
        {activeTab === 'stats' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>Live Statistics</h2>
              <button onClick={fetchStats} className="p-2 rounded-lg bg-muted/30 border border-border/30 text-muted-foreground hover:text-foreground">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <AdminStatCard icon={<Users className="w-5 h-5 text-primary" />} label="Total Users" value={stats?.total_users ?? 0} color="primary" />
              <AdminStatCard icon={<Activity className="w-5 h-5 text-accent" />} label="Active Today" value={stats?.active_users_today ?? 0} color="accent" />
              <AdminStatCard icon={<Gamepad2 className="w-5 h-5 text-primary" />} label="Games Played" value={stats?.total_games_played ?? 0} color="primary" />
              <AdminStatCard icon={<Coins className="w-5 h-5 text-accent" />} label="Coins Total" value={formatCoins(stats?.total_coins_in_circulation ?? 0)} color="accent" raw />
            </div>
            {(stats?.banned_users ?? 0) > 0 && (
              <div className="p-3 rounded-xl border border-destructive/30 bg-destructive/5 flex items-center gap-2">
                <Ban className="w-4 h-4 text-destructive" />
                <span className="text-sm text-destructive font-semibold">{stats?.banned_users} banned users</span>
              </div>
            )}
          </motion.div>
        )}

        {/* USERS TAB */}
        {activeTab === 'users' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {/* Currency Adjustment */}
            <div className="p-4 rounded-2xl border border-border/30" style={{ background: 'oklch(0.16 0.03 250)' }}>
              <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" /> Adjust Currency
              </h3>
              <select
                value={adjustUserId}
                onChange={(e) => setAdjustUserId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm mb-2 focus:outline-none focus:border-primary/60"
              >
                <option value="">Select user...</option>
                {users.filter((u) => u.role !== 'owner').map((u) => (
                  <option key={u.user_id} value={u.user_id}>{u.username} ({formatCoins(u.rayy_coins)} coins)</option>
                ))}
              </select>
              <div className="flex gap-2 mb-2">
                <input
                  type="number"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  placeholder="Amount (+/-)"
                  className="flex-1 px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60"
                />
                <button
                  onClick={adjustCurrency}
                  disabled={!adjustUserId || !adjustAmount}
                  className="px-4 py-2.5 rounded-xl font-bold text-xs text-primary-foreground disabled:opacity-40"
                  style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))' }}
                >
                  Apply
                </button>
              </div>
              <input
                type="text"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="Reason (optional)"
                className="w-full px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60"
              />
            </div>

            {/* Users List */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider" style={{ fontFamily: 'Rajdhani, sans-serif' }}>All Users</h3>
                <button onClick={fetchUsers} className="p-1.5 rounded-lg bg-muted/30 text-muted-foreground hover:text-foreground">
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
              {loadingUsers ? (
                <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-muted/20 animate-pulse" />)}</div>
              ) : (
                <div className="space-y-2">
                  {users.map((u) => (
                    <div key={u.user_id} className={`p-3 rounded-xl border flex items-center gap-3 ${u.is_banned ? 'border-destructive/30 bg-destructive/5' : 'border-border/30'}`}
                      style={u.is_banned ? undefined : { background: 'oklch(0.16 0.03 250)' }}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-foreground truncate">{u.username}</p>
                          {u.role === 'owner' && <span className="text-xs text-accent">👑</span>}
                          {u.is_banned && <span className="text-xs text-destructive">🚫</span>}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-xs text-muted-foreground">Score: {u.total_score.toLocaleString()}</span>
                          <span className="text-xs text-primary">🪙 {formatCoins(u.rayy_coins)}</span>
                        </div>
                      </div>
                      {u.role !== 'owner' && (
                        <button
                          onClick={() => toggleBan(u.user_id, u.is_banned)}
                          className={`p-2 rounded-lg transition-all ${u.is_banned
                            ? 'bg-accent/10 border border-accent/30 text-accent hover:bg-accent/20'
                            : 'bg-destructive/10 border border-destructive/30 text-destructive hover:bg-destructive/20'
                          }`}
                        >
                          {u.is_banned ? <Check className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>System Settings</h2>

            {/* Maintenance Mode */}
            <div className="p-4 rounded-2xl border border-border/30" style={{ background: 'oklch(0.16 0.03 250)' }}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <AlertTriangle className={`w-4 h-4 ${isMaintenance ? 'text-destructive' : 'text-muted-foreground'}`} />
                    Maintenance Mode
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">When ON, only owners can access the app</p>
                </div>
                <button
                  onClick={toggleMaintenance}
                  className={`relative w-12 h-6 rounded-full transition-all duration-300 ${isMaintenance ? 'bg-destructive' : 'bg-muted/40 border border-border'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 ${isMaintenance ? 'left-7' : 'left-1'}`} />
                </button>
              </div>
            </div>

            {/* Game Rewards Info */}
            <div className="p-4 rounded-2xl border border-border/30" style={{ background: 'oklch(0.16 0.03 250)' }}>
              <h3 className="text-sm font-bold text-foreground mb-3">Game Reward Rates</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tap Speed (per tap)</span>
                  <span className="text-primary font-mono font-bold">0.5 coins</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Reaction (per ms under 1s)</span>
                  <span className="text-accent font-mono font-bold">0.1 coins</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Daily Reward (base)</span>
                  <span className="text-primary font-mono font-bold">50 coins</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Streak bonus (per day)</span>
                  <span className="text-primary font-mono font-bold">+10 coins</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Signup bonus</span>
                  <span className="text-accent font-mono font-bold">100 coins</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* LOGS TAB */}
        {activeTab === 'logs' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>Update Logs</h2>

            {/* Create Log */}
            <div className="p-4 rounded-2xl border border-border/30" style={{ background: 'oklch(0.16 0.03 250)' }}>
              <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                <Plus className="w-4 h-4 text-primary" /> Create Update Log
              </h3>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    value={logTitle}
                    onChange={(e) => setLogTitle(e.target.value)}
                    placeholder="Update title"
                    className="flex-1 px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60"
                  />
                  <input
                    value={logVersion}
                    onChange={(e) => setLogVersion(e.target.value)}
                    placeholder="v1.0"
                    className="w-20 px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60"
                  />
                </div>
                <textarea
                  value={logContent}
                  onChange={(e) => setLogContent(e.target.value)}
                  placeholder="Describe what's new..."
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-xl bg-muted/30 border border-border text-foreground text-sm focus:outline-none focus:border-primary/60 resize-none"
                />
                <button
                  onClick={saveUpdateLog}
                  disabled={!logTitle || !logContent || !logVersion || savingLog}
                  className="w-full py-2.5 rounded-xl font-bold text-sm text-primary-foreground disabled:opacity-40"
                  style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))' }}
                >
                  {savingLog ? 'Posting...' : 'Post Update'}
                </button>
              </div>
            </div>

            {/* Logs List */}
            <div className="space-y-2">
              {updateLogs.map((log) => (
                <div key={log.id} className="p-4 rounded-xl border border-border/30" style={{ background: 'oklch(0.16 0.03 250)' }}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <p className="text-sm font-bold text-foreground truncate">{log.title}</p>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 flex-shrink-0">v{log.version}</span>
                    </div>
                    <button onClick={() => deleteLog(log.id)} className="p-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 flex-shrink-0">
                      <Ban className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{log.content}</p>
                  <p className="text-xs text-muted-foreground/60">{new Date(log.created_at).toLocaleString()}</p>
                </div>
              ))}
              {updateLogs.length === 0 && (
                <div className="text-center py-8">
                  <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No logs yet</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function AdminStatCard({ icon, label, value, color, raw = false }: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  color: 'primary' | 'accent';
  raw?: boolean;
}) {
  return (
    <div className={`p-4 rounded-xl border ${color === 'primary' ? 'border-primary/20' : 'border-accent/20'}`}
      style={{ background: `oklch(${color === 'primary' ? '0.65 0.28 270' : '0.72 0.22 190'} / 0.08)` }}>
      <div className="flex items-center gap-2 mb-2">{icon}<span className="text-xs text-muted-foreground">{label}</span></div>
      <p className={`text-2xl font-bold font-mono ${color === 'primary' ? 'text-primary' : 'text-accent'}`}
        style={{ fontFamily: 'Rajdhani, sans-serif' }}>
        {raw ? value : typeof value === 'number' ? value.toLocaleString() : value}
      </p>
    </div>
  );
}
