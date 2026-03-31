import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home, Rocket, Sparkles, Cpu, ShieldCheck,
  Database, Gamepad2, Menu, X, ChevronRight, ExternalLink
} from 'lucide-react';

const NAV = [
  { path: '/',                 label: 'Overview',        icon: Home,         exact: true },
  { path: '/getting-started',  label: 'Getting Started', icon: Rocket,       exact: false },
  { path: '/features',         label: 'Features',        icon: Sparkles,     exact: false },
  { path: '/architecture',     label: 'Architecture',    icon: Cpu,          exact: false },
  { path: '/admin-guide',      label: 'Admin Guide',     icon: ShieldCheck,  exact: false },
  { path: '/database-schema',  label: 'Database Schema', icon: Database,     exact: false },
  { path: '/game-system',      label: 'Game System',     icon: Gamepad2,     exact: false },
];

const VERSION = 'v1.0.0';

export default function DocsLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-border/40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.72 0.22 190))' }}>
            <span className="text-xs font-black text-white" style={{ fontFamily: 'Rajdhani, sans-serif' }}>B</span>
          </div>
          <div>
            <p className="text-sm font-bold text-foreground leading-none" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
              BLKRAYY HUB
            </p>
            <p className="text-[10px] text-muted-foreground leading-none mt-0.5">Documentation</p>
          </div>
        </div>
        <span className="inline-block mt-2.5 text-[10px] px-2 py-0.5 rounded-full font-mono border"
          style={{ background: 'oklch(0.65 0.28 270 / 0.12)', color: 'oklch(0.65 0.28 270)', borderColor: 'oklch(0.65 0.28 270 / 0.3)' }}>
          {VERSION}
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 px-3 py-2">Contents</p>
        {NAV.map(({ path, label, icon: Icon, exact }) => {
          const isActive = exact ? location.pathname === path : location.pathname === path || location.pathname.startsWith(path + '/');
          return (
            <NavLink
              key={path}
              to={path}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 group ${
                isActive
                  ? 'nav-active text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
              }`}
              style={isActive ? { borderLeft: '2px solid oklch(0.65 0.28 270)', background: 'oklch(0.65 0.28 270 / 0.08)' } : { borderLeft: '2px solid transparent' }}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`} />
              <span>{label}</span>
              {isActive && <ChevronRight className="w-3 h-3 ml-auto text-primary" />}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-border/40">
        <a href="https://supabase.com" target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors">
          <ExternalLink className="w-3 h-3" />
          Supabase Dashboard
        </a>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-border/40 sticky top-0 h-screen"
        style={{ background: 'oklch(0.10 0.020 250)' }}>
        <SidebarContent />
      </aside>

      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 lg:hidden"
              style={{ background: 'oklch(0 0 0 / 0.7)' }}
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
              className="fixed left-0 top-0 h-full w-72 z-50 border-r border-border/40 lg:hidden"
              style={{ background: 'oklch(0.10 0.020 250)' }}>
              <div className="absolute top-4 right-4">
                <button onClick={() => setSidebarOpen(false)}
                  className="w-8 h-8 rounded-lg bg-muted/30 flex items-center justify-center text-muted-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center gap-3 px-4 py-3 border-b border-border/40"
          style={{ background: 'oklch(0.11 0.022 250 / 0.95)', backdropFilter: 'blur(12px)' }}>
          <button onClick={() => setSidebarOpen(true)}
            className="w-8 h-8 rounded-lg bg-muted/30 border border-border/40 flex items-center justify-center text-muted-foreground">
            <Menu className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.72 0.22 190))' }}>
              <span className="text-[10px] font-black text-white">B</span>
            </div>
            <span className="text-sm font-bold" style={{ fontFamily: 'Rajdhani, sans-serif' }}>BLKRAYY HUB Docs</span>
          </div>
          <span className="ml-auto text-[10px] font-mono text-muted-foreground">{VERSION}</span>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-6 py-10 lg:px-12">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
