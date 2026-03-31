import { DocH1, DocLead, DocH2, DocH3, DocP, Step, Callout, IC, Divider, FeatureCard } from '../components/DocComponents';
import { BarChart2, Users, Settings, FileText, Ban, Coins, Bell, Shield } from 'lucide-react';

export default function AdminGuidePage() {
  return (
    <div className="space-y-8">
      <DocH1>Admin Guide</DocH1>
      <DocLead>
        A comprehensive walkthrough of the BLKRAYY HUB admin suite for owners.
      </DocLead>

      <DocH2 id="access">Gaining Admin Access</DocH2>
      <DocP>
        The owner role is automatically assigned based on the email used during signup. 
        Once logged in as an owner, you will see a <b>🛡️ Shield Icon</b> in the top right header.
      </DocP>
      <Callout type="note">
        The default owner email is <IC>owner@blkrayy.com</IC>. You can change this in <IC>src/lib/index.ts</IC>.
      </Callout>

      <Divider />

      <DocH2 id="dashboard">Admin Panel Overview</DocH2>
      <DocP>
        The admin suite is divided into four main functional areas to manage the platform effectively.
      </DocP>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FeatureCard 
          icon={<BarChart2 className="w-5 h-5 text-primary" />}
          title="Live Statistics"
          description="View platform-wide KPIs: total users, active today, games played, and coins in circulation."
          tag="Analytics"
        />
        <FeatureCard 
          icon={<Users className="w-5 h-5 text-accent" />}
          title="User Management"
          description="Search, filter, and moderate users. Adjust coin balances and view detailed player profiles."
          tag="Moderation"
        />
        <FeatureCard 
          icon={<Settings className="w-5 h-5 text-primary" />}
          title="System Settings"
          description="Toggle maintenance mode and live-edit game reward rates and signup bonuses."
          tag="Control"
        />
        <FeatureCard 
          icon={<FileText className="w-5 h-5 text-accent" />}
          title="Update Logs"
          description="Create, edit, and delete update logs. Broadcast system announcements to all users."
          tag="Communication"
        />
      </div>

      <DocH2 id="user-control">User Controls</DocH2>
      <Step number={1} title="Searching & Filtering">
        <DocP>
          Use the search bar to find users by username. Filter by <b>Active</b> or <b>Banned</b> to quickly find specific segments.
        </DocP>
      </Step>
      <Step number={2} title="User Profile Modal">
        <DocP>
          Click the <b>👁 Eye Icon</b> on any user to open their profile modal. Here you can see their full game history and transaction logs.
        </DocP>
      </Step>
      <Step number={3} title="Ban / Unban">
        <DocP>
          Instantly block a user from accessing the platform. Banned users see a block screen and cannot play or earn coins.
        </DocP>
        <Callout type="warning">
          Banning a user does not delete their account, but it revokes all access.
        </Callout>
      </Step>
      <Step number={4} title="Adjust Currency">
        <DocP>
          Select a user from the dropdown, enter an amount (positive to add, negative to remove), and provide a reason. 
          The user's balance updates instantly via Supabase.
        </DocP>
      </Step>

      <DocH2 id="system-overrides">System Overrides</DocH2>
      <DocH3 id="maintenance">Maintenance Mode</DocH3>
      <DocP>
        Toggle maintenance mode to prevent all non-owner users from accessing the app. 
        This is useful for database updates or platform-wide changes.
      </DocP>
      
      <DocH3 id="reward-rates">Live Reward Rates</DocH3>
      <DocP>
        Edit the game reward values directly in the admin panel. These values are stored in the <IC>system_settings</IC> table 
        and used by the frontend to calculate earnings in real-time.
      </DocP>
      <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2 ml-2">
        <li><b>Tap Speed (coins/tap):</b> Default 0.5</li>
        <li><b>Reaction Multiplier:</b> Default 0.1</li>
        <li><b>Daily Reward Base:</b> Default 50</li>
        <li><b>Streak Bonus:</b> Default 10</li>
        <li><b>Signup Bonus:</b> Default 100</li>
      </ul>
    </div>
  );
}


