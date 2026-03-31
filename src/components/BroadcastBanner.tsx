import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Megaphone, X, AlertTriangle, Info, CheckCircle, Zap } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Broadcast } from '@/lib/index';

export default function BroadcastBanner() {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);

  useEffect(() => {
    const fetchBroadcasts = async () => {
      const { data } = await supabase
        .from('broadcasts')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (data) setBroadcasts(data as Broadcast[]);
    };

    fetchBroadcasts();

    const channel = supabase
      .channel('broadcasts_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'broadcasts' }, () => {
        fetchBroadcasts();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  if (broadcasts.length === 0) return null;

  const current = broadcasts[0];

  const getIcon = () => {
    switch (current.type) {
      case 'error': return <AlertTriangle className="w-4 h-4" />;
      case 'warning': return <Zap className="w-4 h-4 text-accent" />;
      case 'success': return <CheckCircle className="w-4 h-4 text-green-400" />;
      default: return <Info className="w-4 h-4 text-primary" />;
    }
  };

  const getStyles = () => {
    switch (current.type) {
      case 'error': return 'bg-destructive/20 border-destructive/30 text-destructive-foreground';
      case 'warning': return 'bg-accent/20 border-accent/30 text-accent';
      case 'success': return 'bg-green-500/10 border-green-500/30 text-green-400';
      default: return 'bg-primary/10 border-primary/30 text-primary-foreground';
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        className={`w-full border-b ${getStyles()} relative overflow-hidden`}
      >
        <div className="max-w-lg mx-auto px-4 py-2.5 flex items-center gap-3">
          <div className="flex-shrink-0">{getIcon()}</div>
          <p className="flex-1 text-[11px] font-bold tracking-wide uppercase truncate">
            {current.message}
          </p>
          <button 
            onClick={() => setBroadcasts(prev => prev.slice(1))}
            className="p-1 rounded-md hover:bg-white/10 transition-colors"
          >
            <X className="w-3.5 h-3.5 opacity-60" />
          </button>
        </div>
        {/* Animated line */}
        <motion.div 
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
          className="absolute bottom-0 left-0 right-0 h-[1px] bg-white/20 origin-left"
        />
      </motion.div>
    </AnimatePresence>
  );
}
