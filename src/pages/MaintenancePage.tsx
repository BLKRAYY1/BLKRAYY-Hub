import { motion } from 'framer-motion';
import { Wrench } from 'lucide-react';
import { APP_NAME } from '@/lib/index';

export default function MaintenancePage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, oklch(0.62 0.28 340) 0%, transparent 70%)' }} />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 35 }}
        className="text-center max-w-sm"
      >
        <div className="w-20 h-20 rounded-2xl mx-auto mb-6 flex items-center justify-center border border-destructive/30"
          style={{ background: 'oklch(0.62 0.28 340 / 0.1)', boxShadow: '0 0 32px oklch(0.62 0.28 340 / 0.2)' }}>
          <Wrench className="w-10 h-10 text-destructive" />
        </div>
        <h1 className="text-3xl font-bold text-foreground mb-2" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
          {APP_NAME}
        </h1>
        <h2 className="text-xl font-bold text-destructive mb-3" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
          Under Maintenance
        </h2>
        <p className="text-muted-foreground text-sm mb-6">
          We're making improvements to bring you a better experience. Check back soon!
        </p>
        <div className="flex justify-center gap-2">
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              className="w-2 h-2 rounded-full bg-destructive"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.3 }}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}
