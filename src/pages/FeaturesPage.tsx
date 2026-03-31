import { DocH1, DocLead, DocH2, DocP, FeatureCard, Badge, Divider, DocTable, IC } from '../components/DocComponents';
import { User, Shield, Gamepad, Coins, Trophy, Calendar } from 'lucide-react';

export default function FeaturesPage() {
  return (
    <div className="space-y-8">
      <DocH1>Platform Features</DocH1>
      <DocLead>
        A comprehensive look at the BLKRAYY HUB gaming platform ecosystem and its core systems.
      </DocLead>

      <DocH2 id="auth">Authentication & Roles</DocH2>
      <DocP>
        BLKRAYY HUB uses a robust, role-based authentication system built with Supabase Auth. 
        It supports secure email/password signup and login.
      </DocP>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FeatureCard 
          icon={<User className="w-5 h-5 text-accent" />}
          title="User Role"
          description="Default role for all players. Access to games, profile, and leaderboard."
          tag="Base"
        />
        <FeatureCard 
          icon={<Shield className="w-5 h-5 text-primary" />}
          title="Owner Role"
          description="Admin access to the full control panel, user moderation, and system settings."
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

      <DocH2 id="user-profile">User Profiles & Stats</DocH2>
      <DocP>
        Every user has a dedicated profile tracking their total score, playtime, and coin balance. 
        Detailed game history and transaction logs are provided for full transparency.
      </DocP>
      <div className="p-4 rounded-xl border border-border/30 bg-card/40 space-y-3">
        <div className="flex items-center gap-2">
          <Badge color="primary">Score</Badge>
          <span className="text-xs text-muted-foreground">Aggregated across all mini-games played.</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge color="accent">Playtime</Badge>
          <span className="text-xs text-muted-foreground">Automatically tracked in seconds for every game session.</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge color="green">History</Badge>
          <span className="text-xs text-muted-foreground">Full audit trail of all coin transactions and game results.</span>
        </div>
      </div>
    </div>
  );
}
