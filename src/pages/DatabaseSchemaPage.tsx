import { DocH1, DocLead, DocH2, DocP, Divider, DocTable, ColumnDef, Callout, IC } from '../components/DocComponents';

export default function DatabaseSchemaPage() {
  return (
    <div className="space-y-8">
      <DocH1>Database Schema</DocH1>
      <DocLead>
        BLKRAYY HUB uses a relational PostgreSQL database provided by Supabase.
      </DocLead>

      <DocH2 id="profiles">profiles</DocH2>
      <DocP>
        The central table storing all user-specific data, role, and currency balance.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key (unique identifier)" extra="DEFAULT uuid_generate_v4()" />
        <ColumnDef name="user_id" type="uuid" description="Reference to auth.users.id" extra="FOREIGN KEY" />
        <ColumnDef name="username" type="text" description="Unique display name for the user" />
        <ColumnDef name="total_score" type="bigint" description="Aggregated score from all mini-games" extra="DEFAULT 0" />
        <ColumnDef name="playtime_seconds" type="bigint" description="Total seconds spent in game sessions" extra="DEFAULT 0" />
        <ColumnDef name="rayy_coins" type="numeric" description="Current virtual currency balance" extra="DEFAULT 100" />
        <ColumnDef name="role" type="text" description="'user' or 'owner' roles" extra="CHECK (role IN ('user', 'owner'))" />
        <ColumnDef name="is_banned" type="boolean" description="True if the user is currently blocked" extra="DEFAULT FALSE" />
        <ColumnDef name="created_at" type="timestamptz" description="When the profile was created" />
      </div>

      <DocH2 id="game_results">game_results</DocH2>
      <DocP>
        Detailed logs for every mini-game session completed by a user.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key" />
        <ColumnDef name="user_id" type="uuid" description="User who played the game" extra="FOREIGN KEY" />
        <ColumnDef name="game_type" type="text" description="'tap_speed' or 'reaction_timing'" />
        <ColumnDef name="score" type="integer" description="Raw score achieved in the session" />
        <ColumnDef name="coins_earned" type="numeric" description="Total coins awarded for this result" />
        <ColumnDef name="duration_seconds" type="integer" description="Duration of the game session" />
        <ColumnDef name="created_at" type="timestamptz" description="When the game was completed" />
      </div>

      <DocH2 id="currency_transactions">currency_transactions</DocH2>
      <DocP>
        A full audit trail for all coin changes (earnings, spends, admin adjustments).
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key" />
        <ColumnDef name="user_id" type="uuid" description="User whose balance changed" extra="FOREIGN KEY" />
        <ColumnDef name="amount" type="numeric" description="Positive or negative change amount" />
        <ColumnDef name="type" type="text" description="'earn', 'spend', or 'admin_adjust'" />
        <ColumnDef name="description" type="text" description="Reason for the transaction" />
        <ColumnDef name="created_at" type="timestamptz" description="When the transaction occurred" />
      </div>

      <DocH2 id="daily_rewards">daily_rewards</DocH2>
      <DocP>
        Tracking for the daily claim system and user streaks.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key" />
        <ColumnDef name="user_id" type="uuid" description="User who claimed the reward" extra="FOREIGN KEY" />
        <ColumnDef name="claimed_date" type="date" description="Date the reward was claimed (YYYY-MM-DD)" />
        <ColumnDef name="streak_count" type="integer" description="Current consecutive claim count" extra="DEFAULT 1" />
        <ColumnDef name="coins_awarded" type="numeric" description="Coins given for this claim" />
      </div>

      <DocH2 id="update_logs">update_logs</DocH2>
      <DocP>
        Public change logs and announcements created by owners.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key" />
        <ColumnDef name="title" type="text" description="Title of the update" />
        <ColumnDef name="content" type="text" description="Detailed markdown content" />
        <ColumnDef name="version" type="text" description="Version tag (e.g. v1.1.0)" />
        <ColumnDef name="created_by" type="text" description="Username of the owner who posted" />
      </div>

      <DocH2 id="system_settings">system_settings</DocH2>
      <DocP>
        Key-value storage for system-wide configuration and reward rates.
      </DocP>
      <div className="border border-border/40 rounded-xl px-4 py-2 bg-muted/10">
        <ColumnDef name="id" type="uuid" description="Primary key" />
        <ColumnDef name="key" type="text" description="Setting key (e.g. maintenance_mode)" extra="UNIQUE" />
        <ColumnDef name="value" type="text" description="Setting value as a string" />
      </div>
    </div>
  );
}
