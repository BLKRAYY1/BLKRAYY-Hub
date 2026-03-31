import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Award, Zap, Target, CheckCircle, Lock, 
  Sparkles, Coins, Trophy, Star, ChevronRight,
  Flame, Clock, Calendar, BarChart, Activity
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import Layout from '@/components/Layout';
import { formatCoins } from '@/lib/index';
import type { Achievement, UserAchievement, Quest, UserQuest } from '@/lib/index';
import { toast } from 'sonner';

export default function Challenges() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'quests' | 'achievements'>('quests');
  const [quests, setQuests] = useState<Quest[]>([]);
  const [userQuests, setUserQuests] = useState<UserQuest[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    if (!profile) return;
    setLoading(true);
    const [qRes, uqRes, aRes, uaRes] = await Promise.all([
      supabase.from('quests').select('*'),
      supabase.from('user_quests').select('*').eq('user_id', profile.user_id),
      supabase.from('achievements').select('*').order('requirement_value', { ascending: true }),
      supabase.from('user_achievements').select('*').eq('user_id', profile.user_id)
    ]);
    if (qRes.data) setQuests(qRes.data as Quest[]);
    if (uqRes.data) setUserQuests(uqRes.data as UserQuest[]);
    if (aRes.data) setAchievements(aRes.data as Achievement[]);
    if (uaRes.data) setUserAchievements(uaRes.data as UserAchievement[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [profile?.user_id]);

  const isAchievementUnlocked = (aid: string) => userAchievements.some(ua => ua.achievement_id === aid);
  const isQuestCompleted = (qid: string) => userQuests.find(uq => uq.quest_id === qid)?.is_completed;
  const getQuestProgress = (qid: string) => userQuests.find(uq => uq.quest_id === qid)?.current_value ?? 0;

  return (
    <Layout title="CHALLENGES">
      <div className="p-4 space-y-6">
        
        {/* Tab Switcher */}
        <div className="flex gap-1 p-1 rounded-2xl bg-muted/20 border border-border/30">
          {[
            { id: 'quests', label: 'Daily Quests', icon: Zap },
            { id: 'achievements', label: 'Achievements', icon: Award },
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id 
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}>
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'quests' ? (
            <motion.div key="quests" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-4">
              
              {/* Daily Reset Timer */}
              <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-muted/10 border border-border/20">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" />
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Resets in 12h 45m</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-accent" />
                  <span className="text-[10px] font-bold text-accent uppercase tracking-widest">March 31, 2026</span>
                </div>
              </div>

              {loading ? (
                [...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-3xl bg-muted/20 animate-pulse" />)
              ) : quests.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground italic text-sm">No quests available today.</div>
              ) : (
                quests.map(quest => {
                  const completed = isQuestCompleted(quest.id);
                  const progress = getQuestProgress(quest.id);
                  const percent = Math.min(100, (progress / quest.goal_value) * 100);
                  
                  return (
                    <div key={quest.id} className={`p-5 rounded-3xl border transition-all ${
                      completed ? 'bg-green-500/5 border-green-500/30' : 'bg-muted/10 border-border/40'
                    }`}>
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <div className="space-y-1">
                          <h4 className={`text-sm font-bold ${completed ? 'text-green-400 line-through opacity-60' : 'text-foreground'}`}>
                            {quest.title}
                          </h4>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">{quest.description}</p>
                        </div>
                        <div className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                          completed ? 'bg-green-500/20 border-green-500/40 text-green-400' : 'bg-primary/10 border-primary/30 text-primary'
                        }`}>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="text-xs font-black">{quest.reward_coins}</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                          <span className={completed ? 'text-green-400' : 'text-muted-foreground'}>
                            {completed ? 'Completed' : 'In Progress'}
                          </span>
                          <span className="text-foreground">{progress} / {quest.goal_value}</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted/30 overflow-hidden border border-border/20">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${percent}%` }}
                            className={`h-full rounded-full ${completed ? 'bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.4)]' : 'bg-primary shadow-[0_0_12px_rgba(107,33,168,0.4)]'}`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </motion.div>
          ) : (
            <motion.div key="achievements" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-4">
              
              {/* Achievement Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-3xl bg-primary/10 border border-primary/20 flex flex-col items-center gap-1">
                  <Trophy className="w-5 h-5 text-primary mb-1" />
                  <span className="text-xl font-black text-primary">{userAchievements.length}</span>
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Unlocked</span>
                </div>
                <div className="p-4 rounded-3xl bg-accent/10 border border-accent/20 flex flex-col items-center gap-1">
                  <Star className="w-5 h-5 text-accent mb-1" />
                  <span className="text-xl font-black text-accent">{achievements.length - userAchievements.length}</span>
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">To Go</span>
                </div>
              </div>

              {achievements.map((achievement, idx) => {
                const unlocked = isAchievementUnlocked(achievement.id);
                return (
                  <div key={achievement.id} className={`p-4 rounded-3xl border flex items-center gap-4 transition-all ${
                    unlocked 
                      ? 'bg-primary/10 border-primary/40 shadow-lg shadow-primary/5' 
                      : 'bg-muted/10 border-border/20 opacity-60 grayscale'
                  }`}>
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 flex-shrink-0 ${
                      unlocked ? 'bg-primary/20 border-primary shadow-[0_0_15px_oklch(0.65_0.28_270/0.4)]' : 'bg-muted/30 border-border/40'
                    }`}>
                      {unlocked ? (
                        <Award className="w-8 h-8 text-primary-foreground drop-shadow-[0_0_8px_white]" />
                      ) : (
                        <Lock className="w-6 h-6 text-muted-foreground/30" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className={`text-sm font-bold ${unlocked ? 'text-foreground' : 'text-muted-foreground'}`}>{achievement.title}</h4>
                      <p className="text-[11px] text-muted-foreground leading-tight mt-1">{achievement.description}</p>
                      {unlocked && (
                        <div className="flex items-center gap-1 mt-2">
                          <span className="text-[9px] font-black text-primary uppercase tracking-widest bg-primary/20 px-2 py-0.5 rounded-full">Unlocked</span>
                        </div>
                      )}
                    </div>
                    {!unlocked && (
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[10px] font-black text-muted-foreground">{achievement.requirement_value}</span>
                        <BarChart className="w-4 h-4 text-muted-foreground/30" />
                      </div>
                    )}
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </Layout>
  );
}
