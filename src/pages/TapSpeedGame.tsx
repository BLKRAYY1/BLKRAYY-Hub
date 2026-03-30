import React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Coins, Trophy } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { GAME_CONFIG, formatCoins } from '@/lib/index';
import { toast } from 'sonner';

const GAME_DURATION = GAME_CONFIG.tap_speed.duration;
const COINS_PER_TAP = GAME_CONFIG.tap_speed.coins_per_tap;

type GameState = 'idle' | 'countdown' | 'playing' | 'finished';

export default function TapSpeedGame() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState<GameState>('idle');
  const [taps, setTaps] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [countdown, setCountdown] = useState(3);
  const [personalBest, setPersonalBest] = useState(0);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rippleId = useRef(0);

  useEffect(() => {
    fetchPersonalBest();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  const fetchPersonalBest = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('game_results')
      .select('score')
      .eq('user_id', profile.user_id)
      .eq('game_type', 'tap_speed')
      .order('score', { ascending: false })
      .limit(1)
      .single();
    if (data) setPersonalBest(data.score);
  };

  const startGame = () => {
    setCountdown(3);
    setState('countdown');
    countdownRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(countdownRef.current!);
          beginPlaying();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const beginPlaying = () => {
    setTaps(0);
    setTimeLeft(GAME_DURATION);
    setState('playing');
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          setState('finished');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const handleTap = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (state !== 'playing') return;

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    let x: number, y: number;

    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }

    const id = rippleId.current++;
    setRipples((r) => [...r, { id, x, y }]);
    setTimeout(() => setRipples((r) => r.filter((rp) => rp.id !== id)), 600);
    setTaps((t) => t + 1);
  }, [state]);

  const coinsEarned = Math.floor(taps * COINS_PER_TAP);

  useEffect(() => {
    if (state === 'finished') {
      saveResult();
    }
  }, [state]);

  const saveResult = async () => {
    if (!profile) return;
    const coins = Math.floor(taps * COINS_PER_TAP);

    await supabase.from('game_results').insert({
      user_id: profile.user_id,
      game_type: 'tap_speed',
      score: taps,
      coins_earned: coins,
      duration_seconds: GAME_DURATION,
    });

    await supabase.from('profiles').update({
      total_score: profile.total_score + taps,
      rayy_coins: profile.rayy_coins + coins,
      playtime_seconds: profile.playtime_seconds + GAME_DURATION,
    }).eq('user_id', profile.user_id);

    await supabase.from('currency_transactions').insert({
      user_id: profile.user_id,
      amount: coins,
      type: 'earn',
      description: `Tap Speed Game - ${taps} taps`,
    });

    if (taps > personalBest) setPersonalBest(taps);
    await refreshProfile();
  };

  const progress = ((GAME_DURATION - timeLeft) / GAME_DURATION) * 100;

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-40 px-4 py-3 flex items-center justify-between border-b border-border/50"
        style={{ background: 'oklch(0.12 0.025 250 / 0.95)', backdropFilter: 'blur(12px)' }}>
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>TAP SPEED</h1>
        <div className="flex items-center gap-1 text-primary">
          <Trophy className="w-4 h-4" />
          <span className="text-sm font-bold font-mono">{personalBest}</span>
        </div>
      </div>

      <div className="flex-1 p-4 flex flex-col">
        {/* Stats Bar */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="p-3 rounded-xl border border-border/30 text-center" style={{ background: 'oklch(0.16 0.03 250)' }}>
            <p className="text-xs text-muted-foreground">Taps</p>
            <p className="text-2xl font-bold text-foreground font-mono">{taps}</p>
          </div>
          <div className="p-3 rounded-xl border border-primary/30 text-center" style={{ background: 'oklch(0.65 0.28 270 / 0.1)' }}>
            <p className="text-xs text-muted-foreground">Time</p>
            <p className={`text-2xl font-bold font-mono ${timeLeft <= 3 && state === 'playing' ? 'text-destructive' : 'text-primary'}`}>{timeLeft}s</p>
          </div>
          <div className="p-3 rounded-xl border border-border/30 text-center" style={{ background: 'oklch(0.16 0.03 250)' }}>
            <p className="text-xs text-muted-foreground">Coins</p>
            <p className="text-2xl font-bold text-accent font-mono">{coinsEarned}</p>
          </div>
        </div>

        {/* Timer Progress */}
        {state === 'playing' && (
          <div className="h-2 rounded-full bg-muted/30 mb-6 overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: timeLeft <= 3 ? 'oklch(0.62 0.28 340)' : 'linear-gradient(90deg, oklch(0.65 0.28 270), oklch(0.72 0.22 190))' }}
              animate={{ width: `${100 - progress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        )}

        {/* Main Tap Area */}
        <div className="flex-1 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {state === 'idle' && (
              <motion.button
                key="start"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={startGame}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-48 h-48 rounded-full flex flex-col items-center justify-center text-primary-foreground font-bold text-xl"
                style={{
                  background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))',
                  boxShadow: '0 0 48px oklch(0.65 0.28 270 / 0.4), 0 8px 32px oklch(0.65 0.28 270 / 0.3)'
                }}
              >
                <span className="text-5xl mb-2">👆</span>
                <span style={{ fontFamily: 'Rajdhani, sans-serif' }}>START</span>
              </motion.button>
            )}

            {state === 'countdown' && (
              <motion.div
                key="countdown"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="text-center"
              >
                <motion.p
                  key={countdown}
                  initial={{ scale: 2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-8xl font-bold text-primary"
                  style={{ fontFamily: 'Rajdhani, sans-serif', textShadow: '0 0 32px oklch(0.65 0.28 270)' }}
                >
                  {countdown}
                </motion.p>
                <p className="text-muted-foreground mt-2">Get ready!</p>
              </motion.div>
            )}

            {state === 'playing' && (
              <motion.div
                key="playing"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative w-64 h-64 rounded-full cursor-pointer select-none overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, oklch(0.65 0.28 270 / 0.9), oklch(0.55 0.28 285 / 0.9))',
                  boxShadow: `0 0 ${40 + taps * 0.5}px oklch(0.65 0.28 270 / 0.5), 0 8px 32px oklch(0.65 0.28 270 / 0.3)`
                }}
                onClick={handleTap}
                onTouchStart={handleTap}
              >
                {ripples.map((r) => (
                  <motion.div
                    key={r.id}
                    className="absolute rounded-full bg-white/30 pointer-events-none"
                    style={{ left: r.x, top: r.y, translateX: '-50%', translateY: '-50%' }}
                    initial={{ width: 0, height: 0, opacity: 0.8 }}
                    animate={{ width: 80, height: 80, opacity: 0 }}
                    transition={{ duration: 0.6 }}
                  />
                ))}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-6xl font-bold text-white font-mono" style={{ fontFamily: 'Rajdhani, sans-serif' }}>{taps}</p>
                  <p className="text-white/80 text-sm font-semibold">TAP TAP TAP!</p>
                </div>
              </motion.div>
            )}

            {state === 'finished' && (
              <motion.div
                key="finished"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                className="text-center"
              >
                <div className="w-32 h-32 rounded-full mx-auto mb-4 flex items-center justify-center border border-primary/40"
                  style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270 / 0.2), oklch(0.72 0.22 190 / 0.1))', boxShadow: '0 0 32px oklch(0.65 0.28 270 / 0.3)' }}>
                  <span className="text-5xl">{taps >= personalBest ? '🏆' : '👆'}</span>
                </div>
                <p className="text-4xl font-bold text-foreground font-mono mb-1" style={{ fontFamily: 'Rajdhani, sans-serif' }}>{taps}</p>
                <p className="text-muted-foreground mb-2">taps in {GAME_DURATION} seconds</p>
                {taps >= personalBest && taps > 0 && (
                  <p className="text-accent text-sm font-bold mb-2">🎉 New Personal Best!</p>
                )}
                <div className="flex items-center justify-center gap-2 mb-6">
                  <Coins className="w-4 h-4 text-primary" />
                  <span className="text-xl font-bold text-primary font-mono">+{coinsEarned} RAYY Coins</span>
                </div>
                <div className="flex gap-3 justify-center">
                  <button
                    onClick={() => setState('idle')}
                    className="px-6 py-3 rounded-xl font-bold text-sm text-primary-foreground"
                    style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))', boxShadow: '0 4px 16px oklch(0.65 0.28 270 / 0.4)' }}
                  >
                    Play Again
                  </button>
                  <button
                    onClick={() => navigate(-1)}
                    className="px-6 py-3 rounded-xl font-bold text-sm bg-muted/30 text-foreground border border-border"
                  >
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
