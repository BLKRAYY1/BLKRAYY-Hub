import { DocH1, DocLead, DocH2, DocP, FeatureCard, Badge, Divider, DocTable, IC } from '../components/DocComponents';
import { 
  User, Shield, Gamepad, Coins, Trophy, Calendar, 
  ShoppingBag, Award, Users, MessageSquare, Zap, Bell,
  Flame, Sparkles, Globe, Activity
} from 'lucide-react';

export default function FeaturesPage() {
  return (
    <div className="space-y-8">
      <DocH1>Platform Features</DocH1>
      <DocLead>
        A comprehensive look at the BLKRAYY HUB gaming platform ecosystem and its core systems.
      </DocLead>

      <DocH2 id="v2-expansion">V2 expansion: The Hub evolution</DocH2>
      <DocP>
        The V2 update transforms BLKRAYY HUB from a simple game portal into a full-scale social gaming platform.
      </DocP>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FeatureCard
          icon={<ShoppingBag className="w-5 h-5 text-primary" />}
          title="Neon Market"
          description="A fully integrated shop for buying avatars, borders, and chat colors using RAYY Coins."
          tag="Economy"
        />
        <FeatureCard
          icon={<Zap className="w-5 h-5 text-accent" />}
          title="Challenges & Quests"
          description="Daily quest system and long-term achievements with coin rewards and badge unlocks."
          tag="Engagement"
        />
        <FeatureCard
          icon={<Users className="w-5 h-5 text-primary" />}
          title="Neon Clans"
          description="Create and join clans, compete in clan-based leaderboards, and build a community."
          tag="Social"
        />
        <FeatureCard
          icon={<MessageSquare className="w-5 h-5 text-accent" />}
          title="Global Real-Time Chat"
          description="A cross-platform chat system for all users with support for owner announcements."
          tag="Social"
        />
      </div>

      <Divider />

      <DocH2 id="auth">Authentication & Roles</DocH2>
      <DocP>
        BLKRAYY HUB uses a robust, role-based authentication system built with Supabase Auth.
        It supports secure email/password signup and login.
      </DocP>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FeatureCard
          icon={<User className="w-5 h-5 text-accent" />}
          title="User Role"
          description="Default role for all players. Access to games, profile, shop, and leaderboard."
          tag="Base"
        />
        <FeatureCard
          icon={<Shield className="w-5 h-5 text-primary" />}
          title="Owner Role"
          description="Admin access to the full control panel, user moderation, broadcasts, and system settings."
          tag="Admin"
        />
      </div>

      <DocH2 id="gaming">Gaming System</DocH2>
      <DocP>
        The game hub is designed to be extensible. Each game tracks scores, calculates rewards, and
        updates user stats in real-time via the Supabase client.
      </DocP>
      <DocTable
        headers={['Game', 'Goal', 'Reward Metric']}
        rows={[
          ['Tap Speed', 'Tap as fast as possible in 10s', <IC>0.5 coins/tap</IC>],
          ['Reaction Timing', 'React to a signal as fast as possible', <IC>0.1 coins/ms under 1s</IC>],
        ]}
      />

      <Divider />

      <DocH2 id="economy">The RAYY Economy</DocH2>
      <DocP>
        The platform features a central virtual currency called <IC>RAYY Coins</IC>.
        This is used to incentivize play and track performance.
      </DocP>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-border/40 bg-muted/20">
          <Coins className="w-5 h-5 text-primary mb-2" />
          <h4 className="text-sm font-bold text-foreground mb-1">Earning</h4>
          <p className="text-xs text-muted-foreground">Players earn through gameplay, daily rewards, and signup bonuses.</p>
        </div>
        <div className="p-4 rounded-xl border border-border/40 bg-muted/20">
          <Calendar className="w-5 h-5 text-accent mb-2" />
          <h4 className="text-sm font-bold text-foreground mb-1">Daily Streak</h4>
          <p className="text-xs text-muted-foreground">Claim rewards daily to increase your streak multiplier.</p>
        </div>
        <div className="p-4 rounded-xl border border-border/40 bg-muted/20">
          <Trophy className="w-5 h-5 text-primary mb-2" />
          <h4 className="text-sm font-bold text-foreground mb-1">Leaderboard</h4>
          <p className="text-xs text-muted-foreground">Top players by total score are ranked globally in real-time.</p>
        </div>
      </div>

      <DocH2 id="admin-god-mode">Owner Control Panel (God Mode)</DocH2>
      <DocP>
        Owners have full control over the platform's operation and economy.
      </DocP>
      <div className="p-4 rounded-xl border border-border/30 bg-card/40 space-y-3">
        <div className="flex items-center gap-2">
          <Badge color="primary">User Moderation</Badge>
          <span className="text-xs text-muted-foreground">Ban, Shadow-Ban, or Mute users in real-time.</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge color="accent">Economy Control</Badge>
          <span className="text-xs text-muted-foreground">Adjust user coin balances and scores with full audit logging.</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge color="green">Live Broadcasts</Badge>
          <span className="text-xs text-muted-foreground">Send global banners for maintenance, updates, or announcements.</span>
        </div>
      </div>
    </div>
  );
}
