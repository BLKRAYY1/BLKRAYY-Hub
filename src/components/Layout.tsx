import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  Home, Gamepad2, Trophy, User, ShieldCheck, 
  LogOut, Coins, ShoppingBag, Award, Zap, Bell,
  MessageSquare, LayoutGrid
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ROUTE_PATHS, formatCoins, APP_NAME } from '@/lib/index';
import { toast } from 'sonner';
import BroadcastBanner from './BroadcastBanner';
import GlobalChat from './GlobalChat';

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
}

const navItems = [
  { to: ROUTE_PATHS.DASHBOARD, icon: Home, label: 'Home' },
  { to: ROUTE_PATHS.GAMES, icon: Gamepad2, label: 'Games' },
  { to: ROUTE_PATHS.SHOP, icon: ShoppingBag, label: 'Shop' },
  { to: ROUTE_PATHS.LEADERBOARD, icon: Trophy, label: 'Ranks' },
  { to: ROUTE_PATHS.PROFILE, icon: User, label: 'Profile' },
];

export default function Layout({ children, title }: LayoutProps) {
  const { profile, isOwner, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out');
    navigate(ROUTE_PATHS.LOGIN);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-lg mx-auto relative">
      <BroadcastBanner />
      
      {/* Top Header */}
      <header className="sticky top-0 z-40 px-4 py-3 flex items-center justify-between border-b border-border/50"
        style={{ background: 'oklch(0.12 0.025 250 / 0.95)', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center">
            <span className="text-sm font-bold text-primary" style={{ fontFamily: 'Rajdhani, sans-serif' }}>B</span>
          </div>
          <span className="font-bold text-sm text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
            {title || APP_NAME}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {/* RAYY Coins Balance */}
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 cursor-pointer"
            onClick={() => navigate(ROUTE_PATHS.SHOP)}>
            <Coins className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-bold text-primary font-mono">
              {formatCoins(profile?.rayy_coins ?? 0)}
            </span>
          </div>
          {isOwner && (
            <button
              onClick={() => navigate(ROUTE_PATHS.ADMIN)}
              className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center hover:bg-accent/20 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-accent" />
            </button>
          )}
          <button
            onClick={handleSignOut}
            className="w-8 h-8 rounded-lg bg-muted/50 border border-border/50 flex items-center justify-center hover:bg-destructive/10 hover:border-destructive/30 transition-colors"
          >
            <LogOut className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-24 relative">
        {children}
        <GlobalChat />
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-40 px-4 pb-safe border-t border-border/50"
        style={{ background: 'oklch(0.12 0.025 250 / 0.98)', backdropFilter: 'blur(16px)' }}>
        <div className="flex items-center justify-around py-2">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className={`p-1.5 rounded-lg transition-all duration-200 ${isActive ? 'bg-primary/15' : ''}`}>
                    <Icon className={`w-5 h-5 transition-all duration-200 ${isActive ? 'drop-shadow-[0_0_6px_oklch(0.65_0.28_270)]' : ''}`} />
                  </div>
                  <span className="text-[10px] font-semibold">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
