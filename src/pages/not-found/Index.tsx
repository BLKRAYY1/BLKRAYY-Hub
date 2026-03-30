import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { ROUTE_PATHS } from "@/lib/index";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, oklch(0.65 0.28 270), transparent)' }} />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 35 }}
        className="text-center"
      >
        <p className="text-8xl font-bold text-primary font-mono mb-4" style={{ fontFamily: 'Rajdhani, sans-serif', textShadow: '0 0 32px oklch(0.65 0.28 270 / 0.5)' }}>404</p>
        <h1 className="text-2xl font-bold text-foreground mb-2" style={{ fontFamily: 'Rajdhani, sans-serif' }}>Page Not Found</h1>
        <p className="text-muted-foreground text-sm mb-6">This area of BLKRAYY HUB doesn't exist yet.</p>
        <button
          onClick={() => navigate(ROUTE_PATHS.DASHBOARD)}
          className="px-6 py-3 rounded-xl font-bold text-sm text-primary-foreground"
          style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))', boxShadow: '0 4px 16px oklch(0.65 0.28 270 / 0.4)' }}
        >
          Back to Hub
        </button>
      </motion.div>
    </div>
  );
};

export default NotFound;
