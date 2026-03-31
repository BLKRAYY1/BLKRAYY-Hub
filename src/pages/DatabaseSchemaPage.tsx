import { DocH1, DocLead, DocH2, DocP, Divider, DocTable, ColumnDef, Callout, IC } from '../components/DocComponents';

export default function DatabaseSchemaPage() {
  return (
    <div className="space-y-8 pb-20">
      <DocH1>Database Schema</DocH1>
      <DocLead>
        BLKRAYY HUB uses a relational PostgreSQL database provided by Supabase.
      </DocLead>

      <DocH2 id="profiles">profiles</DocH2>
      <DocP>
        The central table storing all user-specific data, role, and currency balance.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key (unique identifier)" extra="DEFAULT gen_random_uuid()" />
        <ColumnDef name="user_id" type="uuid" description="Reference to auth.users.id" extra="FOREIGN KEY" />
        <ColumnDef name="username" type="text" description="Unique display name for the user" />
        <ColumnDef name="total_score" type="bigint" description="Aggregated score from all mini-games" extra="DEFAULT 0" />
        <ColumnDef name="playtime_seconds" type="bigint" description="Total seconds spent in game sessions" extra="DEFAULT 0" />
        <ColumnDef name="rayy_coins" type="numeric" description="Current virtual currency balance" extra="DEFAULT 100" />
        <ColumnDef name="role" type="text" description="'user' or 'owner' roles" extra="CHECK (role IN ('user', 'owner'))" />
        <ColumnDef name="is_banned" type="boolean" description="True if the user is currently blocked" extra="DEFAULT FALSE" />
        <ColumnDef name="is_shadow_banned" type="boolean" description="True if user is shadow-banned" extra="DEFAULT FALSE" />
        <ColumnDef name="is_muted" type="boolean" description="True if user is muted in chat" extra="DEFAULT FALSE" />
        <ColumnDef name="equipped_avatar" type="text" description="URL to the currently equipped avatar" />
        <ColumnDef name="equipped_border" type="text" description="URL to the currently equipped border" />
      </div>

      <DocH2 id="items">items</DocH2>
      <DocP>
        Catalog of shop items including avatars, borders, and effects.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key" />
        <ColumnDef name="name" type="text" description="Item display name" />
        <ColumnDef name="type" type="text" description="'avatar' or 'border'" />
        <ColumnDef name="price" type="numeric" description="Cost in RAYY Coins" />
        <ColumnDef name="image_url" type="text" description="URL to item asset" />
        <ColumnDef name="rarity" type="text" description="'common', 'rare', 'epic', 'legendary'" />
      </div>

      <DocH2 id="clans">clans</DocH2>
      <DocP>
        System for user-created teams and global clan competition.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key" />
        <ColumnDef name="name" type="text" description="Clan name (unique)" />
        <ColumnDef name="tag" type="text" description="Clan tag (max 4 chars, unique)" />
        <ColumnDef name="owner_id" type="uuid" description="User ID of the clan founder" />
        <ColumnDef name="member_count" type="integer" description="Current total members" extra="DEFAULT 1" />
        <ColumnDef name="total_clan_score" type="bigint" description="Sum of all members' total_score" extra="DEFAULT 0" />
      </div>

      <DocH2 id="messages">messages</DocH2>
      <DocP>
        Real-time global chat messages.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key" />
        <ColumnDef name="user_id" type="uuid" description="Sender's user ID" />
        <ColumnDef name="username" type="text" description="Sender's username" />
        <ColumnDef name="content" type="text" description="Message body" />
        <ColumnDef name="is_announcement" type="boolean" description="True if sent by an owner" />
        <ColumnDef name="created_at" type="timestamptz" description="Time sent" />
      </div>

      <DocH2 id="quests">quests</DocH2>
      <DocP>
        Daily objectives for users to complete.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key" />
        <ColumnDef name="title" type="text" description="Quest title" />
        <ColumnDef name="description" type="text" description="Quest details" />
        <ColumnDef name="reward_coins" type="integer" description="Coins given on completion" />
        <ColumnDef name="goal_type" type="text" description="e.g. 'play_games' or 'earn_coins'" />
        <ColumnDef name="goal_value" type="integer" description="Target value to reach" />
      </div>

      <DocH2 id="broadcasts">broadcasts</DocH2>
      <DocP>
        Global owner announcements visible at the top of the hub.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key" />
        <ColumnDef name="message" type="text" description="Broadcast content" />
        <ColumnDef name="type" type="text" description="'info', 'warning', 'success', 'error'" />
        <ColumnDef name="is_active" type="boolean" description="Visibility toggle" />
        <ColumnDef name="expires_at" type="timestamptz" description="Auto-hide timestamp" />
      </div>

      <Divider />

      <DocH2 id="legacy-tables">Legacy Tables</DocH2>
      <DocP>
        Tables used for core gaming and economy functions.
      </DocP>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Callout type="note">
          <span className="font-bold text-foreground block mb-1">game_results</span>
          Tracks raw scores and coins earned per session.
        </Callout>
        <Callout type="note">
          <span className="font-bold text-foreground block mb-1">currency_transactions</span>
          Audit trail for all coin balance changes.
        </Callout>
        <Callout type="note">
          <span className="font-bold text-foreground block mb-1">daily_rewards</span>
          Tracking for the daily claim system and streaks.
        </Callout>
        <Callout type="note">
          <span className="font-bold text-foreground block mb-1">system_settings</span>
          Global config keys like maintenance_mode.
        </Callout>
      </div>
    </div>
  );
}
