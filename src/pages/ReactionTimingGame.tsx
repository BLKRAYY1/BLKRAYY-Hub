import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Coins, Trophy, Zap } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { GAME_CONFIG } from '@/lib/index';
import { toast } from 'sonner';

const MAX_ROUNDS = 5;
const SCORE_MULTIPLIER = GAME_CONFIG.reaction_timing.score_multiplier;

type PhaseState = 'idle' | 'countdown' | 'waiting' | 'ready' | 'reacted' | 'toosoon' | 'finished';

interface Round {
  reactionTime: number;
  tooSoon: boolean;
}

export default function ReactionTimingGame() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<PhaseState>('idle');
  const [rounds, setRounds] = useState<Round[]>([]);
  const [currentReaction, setCurrentReaction] = useState<number | null>(null);
  const [personalBest, setPersonalBest] = useState<number | null>(null);
  const signalTimeRef = useRef<number>(0);
  const waitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    fetchPersonalBest();
    return () => {
      if (waitTimerRef.current) clearTimeout(waitTimerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  const fetchPersonalBest = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('game_results')
      .select('score')
      .eq('user_id', profile.user_id)
      .eq('game_type', 'reaction_timing')
      .order('score', { ascending: false })
      .limit(1)
      .single();
    if (data) setPersonalBest(data.score);
  };

  const startGame = () => {
    setRounds([]);
    setCountdown(3);
    setPhase('countdown');
    countdownRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(countdownRef.current!);
          startNextRound();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const startNextRound = () => {
    setCurrentReaction(null);
    setPhase('waiting');
    const delay = 1500 + Math.random() * 3000;
    waitTimerRef.current = setTimeout(() => {
      signalTimeRef.current = Date.now();
      setPhase('ready');
    }, delay);
  };

  const handleReact = () => {
    if (phase === 'waiting') {
      if (waitTimerRef.current) clearTimeout(waitTimerRef.current);
      setPhase('toosoon');
      const newRound: Round = { reactionTime: 0, tooSoon: true };
      const newRounds = [...rounds, newRound];
      setRounds(newRounds);
      setTimeout(() => {
        if (newRounds.length >= MAX_ROUNDS) {
          finishGame(newRounds);
        } else {
          startNextRound();
        }
      }, 1200);
      return;
    }

    if (phase === 'ready') {
      const reactionTime = Date.now() - signalTimeRef.current;
      setCurrentReaction(reactionTime);
      setPhase('reacted');
      const newRound: Round = { reactionTime, tooSoon: false };
      const newRounds = [...rounds, newRound];
      setRounds(newRounds);
      setTimeout(() => {
        if (newRounds.length >= MAX_ROUNDS) {
          finishGame(newRounds);
        } else {
          startNextRound();
        }
      }, 1200);
    }
  };

  const getAverageReaction = (rds: Round[]) => {
    const valid = rds.filter((r) => !r.tooSoon && r.reactionTime > 0);
    if (valid.length === 0) return 9999;
    return Math.round(valid.reduce((sum, r) => sum + r.reactionTime, 0) / valid.length);
  };

  const finishGame = async (finalRounds: Round[]) => {
    setPhase('finished');
    if (!profile) return;

    const avgMs = getAverageReaction(finalRounds);
    const score = avgMs < 9999 ? Math.max(0, Math.round((1000 - avgMs) * SCORE_MULTIPLIER)) : 0;
    const coins = Math.max(0, Math.round((1000 - avgMs) * 0.1));

    await supabase.from('game_results').insert({
      user_id: profile.user_id,
      game_type: 'reaction_timing',
      score,
      coins_earned: coins,
      duration_seconds: MAX_ROUNDS * 3,
    });

    await supabase.from('profiles').update({
      total_score: profile.total_score + score,
      rayy_coins: profile.rayy_coins + coins,
      playtime_seconds: profile.playtime_seconds + MAX_ROUNDS * 3,
    }).eq('user_id', profile.user_id);

    await supabase.from('currency_transactions').insert({
      user_id: profile.user_id,
      amount: coins,
      type: 'earn',
      description: `Reaction Timing - ${avgMs}ms avg`,
    });

    if (!personalBest || score > personalBest) setPersonalBest(score);
    await refreshProfile();
  };

  const avgReaction = rounds.length > 0 ? getAverageReaction(rounds) : null;
  const finalScore = avgReaction && avgReaction < 9999 ? Math.max(0, Math.round((1000 - avgReaction) * SCORE_MULTIPLIER)) : 0;
  const finalCoins = avgReaction && avgReaction < 9999 ? Math.max(0, Math.round((1000 - avgReaction) * 0.1)) : 0;

  const getPhaseColor = () => {
    if (phase === 'ready') return 'oklch(0.72 0.22 190)';
    if (phase === 'toosoon') return 'oklch(0.62 0.28 340)';
    if (phase === 'reacted') return 'oklch(0.75 0.24 140)';
    return 'oklch(0.65 0.28 270)';
  };

  const getPhaseText = () => {
    if (phase === 'waiting') return '⏳ Wait for it...';
    if (phase === 'ready') return '⚡ TAP NOW!';
    if (phase === 'toosoon') return '❌ Too Soon!';
    if (phase === 'reacted') return `✅ ${currentReaction}ms!`;
    return '';
  };

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-40 px-4 py-3 flex items-center justify-between border-b border-border/50"
        style={{ background: 'oklch(0.12 0.025 250 / 0.95)', backdropFilter: 'blur(12px)' }}>
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>REACTION TIMING</h1>
        <div className="flex items-center gap-1 text-accent">
          <Trophy className="w-4 h-4" />
          <span className="text-sm font-bold font-mono">{personalBest ?? '—'}</span>
        </div>
      </div>

      <div className="flex-1 p-4 flex flex-col">
        {/* Round progress */}
        {(phase !== 'idle' && phase !== 'countdown') && (
          <div className="flex gap-1.5 mb-6">
            {Array.from({ length: MAX_ROUNDS }).map((_, i) => {
              const rd = rounds[i];
              return (
                <div key={i} className={`flex-1 h-2 rounded-full transition-all duration-300 ${
                  rd ? (rd.tooSoon ? 'bg-destructive' : 'bg-accent') : i === rounds.length ? 'bg-primary/40 animate-pulse' : 'bg-muted/30'
                }`} />
              );
            })}
          </div>
        )}

        {/* Reaction times */}
        {rounds.length > 0 && phase !== 'finished' && (
          <div className="flex gap-2 mb-4 overflow-x-auto">
            {rounds.map((r, i) => (
              <div key={i} className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono flex-shrink-0 ${
                r.tooSoon ? 'bg-destructive/20 text-destructive border border-destructive/30' : 'bg-accent/10 text-accent border border-accent/20'
              }`}>
                {r.tooSoon ? 'SOON' : `${r.reactionTime}ms`}
              </div>
            ))}
          </div>
        )}

        {/* Main area */}
        <div className="flex-1 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {phase === 'idle' && (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
                <span className="text-7xl block mb-4">⚡</span>
                <h2 className="text-2xl font-bold text-foreground mb-2" style={{ fontFamily: 'Rajdhani, sans-serif' }}>REACTION TEST</h2>
                <p className="text-muted-foreground text-sm mb-4">{MAX_ROUNDS} rounds • Tap when the signal turns cyan</p>
                <p className="text-xs text-muted-foreground/60 mb-6">Lower reaction time = higher score!</p>
                <motion.button
                  onClick={startGame}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-4 rounded-2xl font-bold text-lg text-primary-foreground"
                  style={{
                    fontFamily: 'Rajdhani, sans-serif',
                    background: 'linear-gradient(135deg, oklch(0.72 0.22 190), oklch(0.62 0.22 200))',
                    boxShadow: '0 4px 24px oklch(0.72 0.22 190 / 0.4)'
                  }}
                >
                  Start Test
                </motion.button>
              </motion.div>
            )}

            {phase === 'countdown' && (
              <motion.div key="cdown" className="text-center">
                <motion.p
                  key={countdown}
                  initial={{ scale: 2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-8xl font-bold text-accent"
                  style={{ fontFamily: 'Rajdhani, sans-serif', textShadow: '0 0 32px oklch(0.72 0.22 190)' }}
                >
                  {countdown}
                </motion.p>
              </motion.div>
            )}

            {(phase === 'waiting' || phase === 'ready' || phase === 'toosoon' || phase === 'reacted') && (
              <motion.div
                key="tap-area"
                className="w-full"
                onClick={handleReact}
                onTouchStart={handleReact}
              >
                <motion.div
                  animate={{
                    backgroundColor: phase === 'ready' ? 'oklch(0.72 0.22 190 / 0.9)' : phase === 'toosoon' ? 'oklch(0.62 0.28 340 / 0.9)' : phase === 'reacted' ? 'oklch(0.75 0.24 140 / 0.9)' : 'oklch(0.22 0.04 250)',
                    boxShadow: phase === 'ready' ? '0 0 60px oklch(0.72 0.22 190 / 0.6)' : 'none',
                  }}
                  transition={{ duration: 0.15 }}
                  className="rounded-3xl p-8 text-center cursor-pointer select-none"
                  style={{ minHeight: 200 }}
                >
                  <Zap className={`w-12 h-12 mx-auto mb-4 ${phase === 'ready' ? 'text-accent-foreground' : 'text-muted-foreground'}`} />
                  <p className={`text-xl font-bold ${phase === 'ready' ? 'text-accent-foreground' : 'text-muted-foreground'}`}
                    style={{ fontFamily: 'Rajdhani, sans-serif' }}>
                    {getPhaseText()}
                  </p>
                  {phase === 'waiting' && <p className="text-xs text-muted-foreground/60 mt-2">Don't tap yet!</p>}
                  {phase === 'ready' && <p className="text-sm text-accent-foreground/80 mt-2">TAP ANYWHERE!</p>}
                </motion.div>
              </motion.div>
            )}

            {phase === 'finished' && (
              <motion.div key="result" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 25 }} className="text-center w-full">
                <div className="w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center border-2 border-accent/50"
                  style={{ background: 'linear-gradient(135deg, oklch(0.72 0.22 190 / 0.2), oklch(0.65 0.28 270 / 0.1))', boxShadow: '0 0 32px oklch(0.72 0.22 190 / 0.3)' }}>
                  <span className="text-4xl">⚡</span>
                </div>
                <p className="text-sm text-muted-foreground mb-1">Average Reaction</p>
                <p className="text-4xl font-bold text-accent font-mono mb-1" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
                  {avgReaction && avgReaction < 9999 ? `${avgReaction}ms` : 'N/A'}
                </p>

                <div className="grid grid-cols-2 gap-3 my-4">
                  {rounds.map((r, i) => (
                    <div key={i} className={`p-2 rounded-xl border text-center ${r.tooSoon ? 'border-destructive/30 bg-destructive/5' : 'border-accent/20 bg-accent/5'}`}>
                      <p className="text-xs text-muted-foreground">Round {i + 1}</p>
                      <p className={`text-sm font-bold font-mono ${r.tooSoon ? 'text-destructive' : 'text-accent'}`}>
                        {r.tooSoon ? 'TOO SOON' : `${r.reactionTime}ms`}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-center gap-2 mb-2">
                  <span className="text-lg font-bold text-foreground font-mono">Score: {finalScore.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-center gap-2 mb-6">
                  <Coins className="w-4 h-4 text-primary" />
                  <span className="text-xl font-bold text-primary font-mono">+{finalCoins} RAYY Coins</span>
                </div>

                <div className="flex gap-3 justify-center">
                  <button onClick={startGame} className="px-6 py-3 rounded-xl font-bold text-sm text-accent-foreground"
                    style={{ background: 'linear-gradient(135deg, oklch(0.72 0.22 190), oklch(0.62 0.22 200))', boxShadow: '0 4px 16px oklch(0.72 0.22 190 / 0.4)' }}>
                    Play Again
                  </button>
                  <button onClick={() => navigate(-1)} className="px-6 py-3 rounded-xl font-bold text-sm bg-muted/30 text-foreground border border-border">
                    Back
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
