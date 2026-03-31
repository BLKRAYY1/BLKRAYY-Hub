import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, X, Send, User, Shield, 
  Trash2, Bell, VolumeX, Ghost, Flame, 
  Crown, Sparkles, Zap, DollarSign, Globe
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import type { Message } from '@/lib/index';
import { toast } from 'sonner';

export default function GlobalChat() {
  const { user, profile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async () => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setMessages((data as Message[]).reverse());
  };

  useEffect(() => {
    fetchMessages();

    const channel = supabase
      .channel('chat_realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        setMessages(prev => [...prev.slice(-49), payload.new as Message]);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, () => {
        fetchMessages();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !user || !profile || loading) return;
    if (profile.is_muted) {
      toast.error('You are currently muted from chat');
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('messages').insert({
      user_id: user.id,
      username: profile.username,
      content: input.trim(),
      is_announcement: profile.role === 'owner'
    });

    if (error) {
      toast.error('Failed to send message');
    } else {
      setInput('');
    }
    setLoading(false);
  };

  return (
    <>
      {/* Floating Toggle */}
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 right-4 z-50 w-12 h-12 rounded-full flex items-center justify-center shadow-lg border border-primary/40 transition-all active:scale-90"
        style={{ 
          background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))',
          boxShadow: '0 0 20px oklch(0.65 0.28 270 / 0.4)' 
        }}
      >
        <MessageSquare className="w-5 h-5 text-primary-foreground" />
      </button>

      {/* Chat Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed inset-0 z-[60] bg-background/95 backdrop-blur-xl flex flex-col max-w-lg mx-auto"
          >
            {/* Header */}
            <div className="p-4 border-b border-border/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-bold" style={{ fontFamily: 'Rajdhani, sans-serif' }}>GLOBAL HUB CHAT</h2>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-lg bg-muted/30 border border-border/40 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages Area */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar"
            >
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground/40 gap-3">
                  <MessageSquare className="w-12 h-12 opacity-10" />
                  <p className="text-sm">Be the first to say something!</p>
                </div>
              )}
              {messages.map((m, idx) => {
                const isOwn = m.user_id === user?.id;
                const isOwner = m.is_announcement;
                return (
                  <motion.div 
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.01 }}
                    className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 px-1">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${
                        isOwner ? 'text-accent' : isOwn ? 'text-primary' : 'text-muted-foreground'
                      }`}>
                        {m.username}
                      </span>
                      {isOwner && <Crown className="w-3 h-3 text-accent" />}
                    </div>
                    <div 
                      className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm border shadow-sm ${
                        isOwner 
                          ? 'bg-accent/10 border-accent/30 text-accent font-semibold' 
                          : isOwn 
                            ? 'bg-primary border-primary/40 text-primary-foreground' 
                            : 'bg-muted/20 border-border/30 text-foreground'
                      }`}
                      style={isOwn && !isOwner ? { 
                        background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))' 
                      } : undefined}
                    >
                      {m.content}
                    </div>
                    <span className="text-[9px] text-muted-foreground/50 mt-1 px-1">
                      {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-border/50 bg-muted/10">
              {profile?.is_muted ? (
                <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-bold">
                  <VolumeX className="w-4 h-4" /> YOU ARE CURRENTLY MUTED
                </div>
              ) : !user ? (
                <div className="text-center p-3 text-xs text-muted-foreground">
                  Sign in to participate in the chat
                </div>
              ) : (
                <form onSubmit={sendMessage} className="flex gap-2">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 px-4 py-2.5 rounded-xl bg-muted/30 border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/60 transition-all"
                    maxLength={200}
                  />
                  <button 
                    type="submit"
                    disabled={!input.trim() || loading}
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-primary-foreground disabled:opacity-40 transition-all active:scale-95"
                    style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))' }}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
