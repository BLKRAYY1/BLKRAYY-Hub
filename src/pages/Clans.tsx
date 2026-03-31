import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, Users, Trophy, Plus, Search, 
  ChevronRight, Crown, Star, UserPlus, 
  Trash2, LogOut, LayoutGrid, Award, 
  Activity, Zap, Globe
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import Layout from '@/components/Layout';
import { formatCoins, getInitials } from '@/lib/index';
import type { Clan, ClanMember, UserProfile } from '@/lib/index';
import { toast } from 'sonner';

export default function Clans() {
  const { profile, refreshProfile } = useAuth();
  const [clans, setClans] = useState<Clan[]>([]);
  const [userClanMember, setUserClanMember] = useState<ClanMember | null>(null);
  const [userClan, setUserClan] = useState<Clan | null>(null);
  const [clanMembers, setClanMembers] = useState<(ClanMember & { username: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [newClanName, setNewClanName] = useState('');
  const [newClanTag, setNewClanTag] = useState('');

  const fetchData = async () => {
    if (!profile) return;
    setLoading(true);
    
    const [clansRes, memberRes] = await Promise.all([
      supabase.from('clans').select('*').order('total_clan_score', { ascending: false }),
      supabase.from('clan_members').select('*').eq('user_id', profile.user_id).single()
    ]);

    if (clansRes.data) setClans(clansRes.data as Clan[]);
    if (memberRes.data) {
      const member = memberRes.data as ClanMember;
      setUserClanMember(member);
      const clan = (clansRes.data as Clan[]).find(c => c.id === member.clan_id);
      if (clan) setUserClan(clan);

      // Fetch all members of this clan
      const { data: members } = await supabase
        .from('clan_members')
        .select('*, profiles:user_id(username)')
        .eq('clan_id', member.clan_id);
      
      if (members) {
        setClanMembers(members.map(m => ({
          ...m,
          username: (m.profiles as any)?.username ?? 'Unknown'
        })));
      }
    } else {
      setUserClanMember(null);
      setUserClan(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [profile?.user_id]);

  const createClan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newClanName || !newClanTag) return;
    if (newClanTag.length > 4) { toast.error('Tag max 4 chars'); return; }

    const { data: clan, error } = await supabase.from('clans').insert({
      name: newClanName,
      tag: newClanTag.toUpperCase(),
      owner_id: profile.user_id,
      total_clan_score: profile.total_score
    }).select().single();

    if (error) {
      toast.error(error.message.includes('unique') ? 'Name or Tag already taken' : 'Failed to create clan');
    } else {
      await supabase.from('clan_members').insert({
        clan_id: clan.id,
        user_id: profile.user_id,
        role: 'owner'
      });
      toast.success(`Clan ${clan.name} created!`);
      setIsCreating(false);
      fetchData();
    }
  };

  const joinClan = async (clan: Clan) => {
    if (!profile) return;
    const { error } = await supabase.from('clan_members').insert({
      clan_id: clan.id,
      user_id: profile.user_id,
      role: 'member'
    });

    if (error) {
      toast.error('Failed to join clan');
    } else {
      // Update member count
      await supabase.from('clans').update({
        member_count: clan.member_count + 1,
        total_clan_score: clan.total_clan_score + profile.total_score
      }).eq('id', clan.id);
      
      toast.success(`Joined ${clan.name}!`);
      fetchData();
    }
  };

  const leaveClan = async () => {
    if (!userClanMember || !userClan || !profile) return;
    if (userClanMember.role === 'owner') {
      toast.error('Owner cannot leave. Dissolve the clan instead.');
      return;
    }

    const { error } = await supabase.from('clan_members').delete().eq('id', userClanMember.id);
    if (!error) {
      await supabase.from('clans').update({
        member_count: userClan.member_count - 1,
        total_clan_score: userClan.total_clan_score - profile.total_score
      }).eq('id', userClan.id);
      
      toast.success('Left clan');
      fetchData();
    }
  };

  const dissolveClan = async () => {
    if (!userClan || userClanMember?.role !== 'owner') return;
    if (!confirm('Dissolve clan? This cannot be undone.')) return;

    const { error } = await supabase.from('clans').delete().eq('id', userClan.id);
    if (!error) {
      toast.success('Clan dissolved');
      fetchData();
    }
  };

  const filteredClans = clans.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.tag.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout title="NEON CLANS">
      <div className="p-4 space-y-6">

        {userClan ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            {/* My Clan Dashboard */}
            <div className="p-6 rounded-3xl border-2 border-primary/40 relative overflow-hidden"
              style={{ background: 'oklch(0.16 0.03 250)', boxShadow: '0 0 30px oklch(0.65 0.28 270 / 0.15)' }}>
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
              
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-primary/20 border border-primary/40 flex items-center justify-center text-2xl font-black text-primary drop-shadow-[0_0_8px_oklch(0.65_0.28_270)]">
                    {userClan.tag}
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-foreground uppercase tracking-tight" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
                      {userClan.name}
                    </h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-muted/20 px-2 py-0.5 rounded-full">
                        {userClan.member_count} Members
                      </span>
                      <span className="text-[10px] font-bold text-primary uppercase tracking-widest bg-primary/10 px-2 py-0.5 rounded-full">
                        RANK #1
                      </span>
                    </div>
                  </div>
                </div>
                {userClanMember?.role === 'owner' ? (
                  <button onClick={dissolveClan} className="p-2.5 rounded-xl bg-destructive/10 text-destructive border border-destructive/30 hover:bg-destructive/20 transition-all">
                    <Trash2 className="w-5 h-5" />
                  </button>
                ) : (
                  <button onClick={leaveClan} className="p-2.5 rounded-xl bg-muted/30 text-muted-foreground border border-border hover:text-destructive transition-all">
                    <LogOut className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-muted/20 border border-border/20">
                  <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Total Score</p>
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-primary" />
                    <span className="text-lg font-black text-foreground font-mono">{userClan.total_clan_score.toLocaleString()}</span>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-muted/20 border border-border/20">
                  <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Clan Level</p>
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-accent" />
                    <span className="text-lg font-black text-foreground font-mono">14</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Members List */}
            <div className="space-y-3">
              <h3 className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">CLAN ROSTER</h3>
              <div className="space-y-2">
                {clanMembers.map(m => (
                  <div key={m.id} className="p-3 rounded-2xl border border-border/30 bg-muted/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold ${
                        m.role === 'owner' ? 'bg-accent/20 text-accent border border-accent/40' : 'bg-primary/10 text-primary border border-primary/20'
                      }`}>
                        {getInitials(m.username)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-foreground">{m.username}</span>
                          {m.role === 'owner' && <Crown className="w-3 h-3 text-accent" />}
                          {m.role === 'officer' && <Shield className="w-3 h-3 text-primary" />}
                        </div>
                        <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{m.role}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-primary uppercase tracking-widest bg-primary/5 px-2 py-0.5 rounded-full">ACTIVE</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {/* Search & Header */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>JOIN A CLAN</h2>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Connect and Compete</p>
              </div>
              <button onClick={() => setIsCreating(true)} className="p-3 rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-all active:scale-95">
                <Plus className="w-6 h-6" />
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or tag..."
                className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-muted/20 border border-border/50 text-sm focus:outline-none focus:border-primary/60 transition-all" />
            </div>

            {/* Clans List */}
            <div className="space-y-3">
              {loading ? (
                [...Array(4)].map((_, i) => <div key={i} className="h-20 rounded-3xl bg-muted/20 animate-pulse" />)
              ) : filteredClans.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground italic text-sm">No clans found. Create your own!</div>
              ) : (
                filteredClans.map((clan, idx) => (
                  <motion.div key={clan.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }}
                    className="p-4 rounded-3xl border border-border/40 bg-muted/10 flex items-center justify-between group hover:border-primary/40 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center text-sm font-black text-primary">
                        {clan.tag}
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-foreground uppercase">{clan.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Users className="w-3 h-3 text-muted-foreground" />
                          <span className="text-[10px] font-bold text-muted-foreground">{clan.member_count} Members</span>
                          <Trophy className="w-3 h-3 text-primary ml-1" />
                          <span className="text-[10px] font-bold text-primary">{formatCoins(Number(clan.total_clan_score))}</span>
                        </div>
                      </div>
                    </div>
                    <button onClick={() => joinClan(clan)} className="p-3 rounded-2xl bg-muted/30 border border-border/50 text-muted-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-all">
                      <UserPlus className="w-5 h-5" />
                    </button>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Create Clan Modal */}
        <AnimatePresence>
          {isCreating && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-background/80 backdrop-blur-md">
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                className="w-full max-w-sm p-6 rounded-3xl border border-primary/40 shadow-2xl"
                style={{ background: 'oklch(0.16 0.03 250)' }}>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-black text-foreground">CREATE NEW CLAN</h3>
                  <button onClick={() => setIsCreating(false)} className="p-2 rounded-xl bg-muted/30 text-muted-foreground"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={createClan} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1.5">CLAN NAME</label>
                    <input value={newClanName} onChange={e => setNewClanName(e.target.value)} placeholder="Neon Knights" required
                      className="w-full px-4 py-3 rounded-xl bg-muted/30 border border-border text-sm" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1.5">CLAN TAG (MAX 4 CHARS)</label>
                    <input value={newClanTag} onChange={e => setNewClanTag(e.target.value)} placeholder="NEON" required maxLength={4}
                      className="w-full px-4 py-3 rounded-xl bg-muted/30 border border-border text-sm uppercase" />
                  </div>
                  <button type="submit" className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-black text-sm shadow-lg shadow-primary/30 transition-all active:scale-95">
                    ESTABLISH CLAN
                  </button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </Layout>
  );
}

function X({ className }: { className?: string }) { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>; }
