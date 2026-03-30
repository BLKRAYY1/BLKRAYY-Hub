import React, { useState, useEffect, createContext, useContext } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { UserProfile } from '@/lib/index';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  isOwner: boolean;
  signUp: (email: string, password: string, username: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const OWNER_EMAIL = 'owner@blkrayy.com';

async function createProfile(userId: string, email: string, username: string) {
  const { data, error } = await supabase.from('profiles').insert({
    user_id: userId,
    username,
    role: email === OWNER_EMAIL ? 'owner' : 'user',
    rayy_coins: 100,
    total_score: 0,
    playtime_seconds: 0,
    is_banned: false,
  }).select().single();
  return { data, error };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOrCreateProfile = async (u: User) => {
    try {
      // Try to fetch existing profile
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', u.id)
        .single();

      if (data) {
        setProfile(data as UserProfile);
        return;
      }

      // No profile found — auto-create one
      if (error?.code === 'PGRST116') {
        const username = (u.email ?? 'user').split('@')[0];
        const { data: created } = await createProfile(u.id, u.email ?? '', username);
        if (created) setProfile(created as UserProfile);
      }
    } catch {
      // Table may not exist yet — silently continue, user is still logged in
      setProfile(null);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchOrCreateProfile(session.user).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchOrCreateProfile(session.user);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Real-time profile sync
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`profile:${user.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'profiles',
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        if (payload.new) setProfile(payload.new as UserProfile);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        return { error: 'Wrong email or password. Please check and try again.' };
      }
      if (error.message.includes('Email not confirmed')) {
        return { error: 'Please confirm your email first, or disable email confirmation in Supabase.' };
      }
      return { error: error.message };
    }
    return { error: null };
  };

  const signUp = async (email: string, password: string, username: string): Promise<{ error: string | null }> => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };
    if (data.user) {
      const { error: profileError } = await createProfile(data.user.id, email, username);
      if (profileError) {
        // Profile table might not exist yet — return a helpful message
        return { error: 'Account created but database not set up yet. Please run the SQL schema in Supabase.' };
      }
    }
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (user) await fetchOrCreateProfile(user);
  };

  const isOwner = profile?.role === 'owner';

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, isOwner, signUp, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
