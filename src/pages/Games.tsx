import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import Layout from '@/components/Layout';
import { ROUTE_PATHS, GAME_CONFIG } from '@/lib/index';

export default function Games() {
  const navigate = useNavigate();

  const games = [
    {
      key: 'tap_speed',
      path: ROUTE_PATHS.GAME_TAP,
      gradient: 'oklch(0.65 0.28 270)',
      tips: ['Tap faster for higher scores', '0.5 coins per tap', 'Max 10 seconds'],
    },
    {
      key: 'reaction_timing',
      path: ROUTE_PATHS.GAME_REACTION,
      gradient: 'oklch(0.72 0.22 190)',
      tips: ['Faster reactions = more coins', 'Random signal timing', 'Best of 5 rounds'],
    },
  ];

  return (
    <Layout title="Game Hub">
      <div className="p-4 space-y-4">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 35 }}>
          <h1 className="text-3xl font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>GAME HUB</h1>
          <p className="text-sm text-muted-foreground mt-1">Play games. Earn RAYY Coins. Dominate the leaderboard.</p>
        </motion.div>

        {/* Game Cards */}
        <div className="space-y-4">
          {games.map(({ key, path, gradient, tips }, idx) => {
            const config = GAME_CONFIG[key as keyof typeof GAME_CONFIG];
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 35, delay: idx * 0.1 }}
              >
                <motion.button
                  onClick={() => navigate(path)}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full p-5 rounded-2xl border text-left relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${gradient}/20 0%, oklch(0.16 0.03 250) 60%)`,
                    borderColor: `${gradient}/35`,
                    boxShadow: `0 8px 32px ${gradient}/15, inset 0 1px 0 oklch(1 0 0 / 0.05)`
                  }}
                >
                  {/* BG glow */}
                  <div className="absolute top-0 right-0 w-24 h-24 rounded-full -translate-y-8 translate-x-8 opacity-30"
                    style={{ background: `radial-gradient(circle, ${gradient}, transparent)` }} />

                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <span className="text-5xl block mb-3">{config.icon}</span>
                      <h2 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>{config.name}</h2>
                      <p className="text-sm text-muted-foreground mt-1">{config.description}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground mt-1 flex-shrink-0" />
                  </div>

                  {/* Tips */}
                  <div className="space-y-1.5">
                    {tips.map((tip) => (
                      <div key={tip} className="flex items-center gap-2">
                        <div className="w-1 h-1 rounded-full" style={{ background: gradient }} />
                        <span className="text-xs text-muted-foreground">{tip}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-primary-foreground"
                    style={{ background: `linear-gradient(135deg, ${gradient}, ${gradient}/80)`, boxShadow: `0 4px 12px ${gradient}/40` }}>
                    Play Now
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </motion.button>
              </motion.div>
            );
          })}
        </div>

        {/* Coming Soon */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
          <div className="p-4 rounded-2xl border border-dashed border-border/40"
            style={{ background: 'oklch(0.14 0.025 250)' }}>
            <div className="text-center py-4">
              <span className="text-3xl">🔮</span>
              <p className="text-sm font-bold text-muted-foreground mt-2" style={{ fontFamily: 'Rajdhani, sans-serif' }}>MORE GAMES COMING SOON</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Stay tuned for new challenges</p>
            </div>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}
