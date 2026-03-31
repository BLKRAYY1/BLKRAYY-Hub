import { ArrowRight, Zap, Shield, Database, Layout, Gamepad2 } from 'lucide-react';
import { DocH1, DocLead, DocH2, DocP, FeatureCard, Badge } from '../components/DocComponents';
import { useNavigate } from 'react-router-dom';

export default function HomePage() {
  const navigate = useNavigate();
  return (
    <div className="space-y-8">
      <div className="relative py-10">
        <div className="absolute -top-10 -left-10 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-20 -right-10 w-48 h-48 bg-accent/10 rounded-full blur-3xl pointer-events-none" />
        
        <Badge color="primary">Welcome to BLKRAYY HUB</Badge>
        <DocH1>The Future of Mobile Gaming Hubs</DocH1>
        <DocLead>
          BLKRAYY HUB is a high-performance, mobile-first competitive gaming platform built with React, Vite, and Supabase. 
          Earn RAYY Coins, climb the leaderboard, and manage everything with a powerful real-time admin suite.
        </DocLead>
        
        <div className="flex flex-wrap gap-4 mt-6">
          <button 
            onClick={() => navigate('/getting-started')}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-primary text-primary-foreground glow-primary transition-all hover:scale-[1.02]"
          >
            Get Started <ArrowRight className="w-4 h-4" />
          </button>
          <button 
            onClick={() => navigate('/architecture')}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-muted/30 border border-border/40 text-foreground hover:bg-muted/50 transition-all"
          >
            View Architecture
          </button>
        </div>
      </div>

      <DocH2 id="core-pillars">Core Platform Pillars</DocH2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FeatureCard 
          icon={<Zap className="w-5 h-5 text-accent" />}
          title="Real-Time Performance"
          description="Powered by Supabase Realtime. Scores, coins, and leaderboards update instantly across all connected devices."
          tag="Engine"
        />
        <FeatureCard 
          icon={<Shield className="w-5 h-5 text-primary" />}
          title="Secure Economy"
          description="Role-based access control (RLS) ensures only authenticated users can earn coins and only owners can adjust them."
          tag="Security"
        />
        <FeatureCard 
          icon={<Gamepad2 className="w-5 h-5 text-accent" />}
          title="Mobile-First Games"
          description="Lightweight mini-games optimized for touch interactions and low-latency feedback."
          tag="Experience"
        />
        <FeatureCard 
          icon={<Layout className="w-5 h-5 text-primary" />}
          title="Admin Supremacy"
          description="A comprehensive admin panel for live monitoring, user management, and system-wide overrides."
          tag="Control"
        />
      </div>

      <DocH2 id="tech-stack">Modern Tech Stack</DocH2>
      <DocP>
        BLKRAYY HUB leverages a cutting-edge stack to provide the best possible developer and player experience.
      </DocP>
      <div className="flex flex-wrap gap-3">
        {['React 18', 'TypeScript', 'Vite', 'Tailwind CSS v4', 'Supabase', 'Framer Motion', 'Lucide Icons', 'Recharts'].map(tech => (
          <span key={tech} className="px-3 py-1.5 rounded-lg bg-muted/30 border border-border/30 text-xs font-semibold text-muted-foreground">
            {tech}
          </span>
        ))}
      </div>

      <div className="mt-16 p-8 rounded-2xl border border-primary/20 bg-primary/5 relative overflow-hidden text-center">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
        <h3 className="text-2xl font-bold mb-3 text-foreground" style={{ fontFamily: 'Rajdhani, sans-serif' }}>Ready to deploy?</h3>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">
          Jump straight into the Getting Started guide to connect your Supabase backend and launch the platform.
        </p>
        <button 
          onClick={() => navigate('/getting-started')}
          className="px-8 py-3 rounded-xl font-bold text-sm bg-foreground text-background transition-all hover:bg-foreground/90"
        >
          View Installation Guide
        </button>
      </div>
    </div>
  );
}
