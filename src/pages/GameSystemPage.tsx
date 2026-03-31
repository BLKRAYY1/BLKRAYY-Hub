import { DocH1, DocLead, DocH2, DocH3, DocP, CodeBlock, Callout, IC, Divider, DocTable, FeatureCard } from '../components/DocComponents';
import { Gamepad2, Timer, Zap, Trophy } from 'lucide-react';

export default function GameSystemPage() {
  return (
    <div className="space-y-8">
      <DocH1>Game System Architecture</DocH1>
      <DocLead>
        How BLKRAYY HUB mini-games calculate scores and reward coins.
      </DocLead>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FeatureCard 
          icon={<Zap className="w-5 h-5 text-primary" />}
          title="Tap Speed Game"
          description="Test your finger speed in a high-intensity 10-second challenge."
          tag="Fast-Paced"
        />
        <FeatureCard 
          icon={<Timer className="w-5 h-5 text-accent" />}
          title="Reaction Timing"
          description="Measure your reflexes with a random signal reaction test."
          tag="Precision"
        />
      </div>

      <Divider />

      <DocH2 id="tap-speed">Game 1: Tap Speed</DocH2>
      <DocP>
        The Tap Speed game measures the total number of clicks or taps a user can perform within a 10-second window.
      </DocP>
      <DocH3>Scoring Formula</DocH3>
      <CodeBlock lang="javascript">
{`const score = tapCount;
const coinsEarned = tapCount * tapSpeedRate; // Default tapSpeedRate = 0.5`}
      </CodeBlock>
      <DocP>
        A user who achieves 80 taps in 10 seconds would earn <b>40 RAYY Coins</b> (80 * 0.5).
      </DocP>

      <DocH2 id="reaction-timing">Game 2: Reaction Timing</DocH2>
      <DocP>
        The Reaction Timing game measures the time between a visual signal and a user's click. 
        Shorter reaction times result in higher scores and rewards.
      </DocP>
      <DocH3>Scoring Formula</DocH3>
      <CodeBlock lang="javascript">
{`// Reaction time in milliseconds
const score = 1000 - reactionTime; // Max score of 1000 for 0ms reaction
const coinsEarned = Math.max(0, (1000 - reactionTime) * reactionRate); // Default reactionRate = 0.1`}
      </CodeBlock>
      <DocP>
        A user with a 250ms reaction time would achieve a score of <b>750</b> and earn <b>75 RAYY Coins</b> (750 * 0.1).
      </DocP>

      <Divider />

      <DocH2 id="state-management">Game State Management</DocH2>
      <DocP>
        Each game component handles its own internal state (start, active, finished) and utilizes 
        Framer Motion for high-quality visual feedback.
      </DocP>
      <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2 ml-2">
        <li><b>Start:</b> Resets the session timer and score.</li>
        <li><b>Active:</b> Captures inputs and updates the UI at 60fps.</li>
        <li><b>Finished:</b> Triggers the reward calculation and database sync.</li>
      </ul>
      <Callout type="tip">
        All games use the <IC>useAuth</IC> hook to verify the session before submitting results to the database.
      </Callout>

      <DocH2 id="reward-submission">Database Submission</DocH2>
      <DocP>
        Upon game completion, two primary records are created in a single transaction-like flow:
      </DocP>
      <CodeBlock lang="typescript">
{`// 1. Submit game record
await supabase.from('game_results').insert({
  user_id: user.id,
  game_type: 'tap_speed',
  score: currentScore,
  coins_earned: coinsEarned,
  duration_seconds: 10
});

// 2. Submit transaction log
await supabase.from('currency_transactions').insert({
  user_id: user.id,
  amount: coinsEarned,
  type: 'earn',
  description: 'Tap Speed Reward'
});`}
      </CodeBlock>
    </div>
  );
}


