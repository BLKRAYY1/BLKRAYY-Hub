import { DocH1, DocLead, DocH2, DocP, CodeBlock, Callout, IC, Divider, DocTable, FeatureCard } from '../components/DocComponents';
import { Cpu, Database, Layout, Shield } from 'lucide-react';

export default function ArchitecturePage() {
  return (
    <div className="space-y-8">
      <DocH1>Platform Architecture</DocH1>
      <DocLead>
        A deep dive into the technical stack, data flow, and security model behind BLKRAYY HUB.
      </DocLead>

      <DocH2 id="tech-stack">Core Technology Stack</DocH2>
      <DocP>
        BLKRAYY HUB is built with a focus on speed, real-time updates, and a modern developer experience.
      </DocP>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FeatureCard 
          icon={<Layout className="w-5 h-5 text-primary" />}
          title="React 18 + Vite"
          description="High-performance frontend with optimized build times and modern component architecture."
          tag="Frontend"
        />
        <FeatureCard 
          icon={<Database className="w-5 h-5 text-accent" />}
          title="Supabase Backend"
          description="PostgreSQL database, real-time subscriptions, and secure authentication as a service."
          tag="Backend"
        />
        <FeatureCard 
          icon={<Cpu className="w-5 h-5 text-primary" />}
          title="Tailwind CSS v4"
          description="Utility-first styling for a sleek cyberpunk UI with zero runtime overhead."
          tag="Styling"
        />
        <FeatureCard 
          icon={<Shield className="w-5 h-5 text-accent" />}
          title="TypeScript"
          description="Type-safe codebase for reliable development and fewer runtime errors."
          tag="Reliability"
        />
      </div>

      <Divider />

      <DocH2 id="data-flow">Real-Time Data Flow</DocH2>
      <DocP>
        The platform utilizes Supabase Realtime to push updates to the client without page refreshes. 
        When a user finishes a game:
      </DocP>
      <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-4 ml-2">
        <li>
          <b>Client:</b> Submits <IC>game_result</IC> and <IC>currency_transaction</IC> to Supabase.
        </li>
        <li>
          <b>Database:</b> Updates the user's <IC>rayy_coins</IC> and <IC>total_score</IC> in the <IC>profiles</IC> table.
        </li>
        <li>
          <b>Real-Time:</b> Supabase pushes the new profile data to the user's dashboard and leaderboard instantly.
        </li>
        <li>
          <b>Admin:</b> The admin panel receives the new game activity via the <IC>supabase_realtime</IC> publication.
        </li>
      </ol>

      <DocH2 id="security">Security & RLS Policies</DocH2>
      <DocP>
        Security is handled at the database level using Row Level Security (RLS). 
        This ensures that users can only modify their own data and owners have broader control.
      </DocP>
      <CodeBlock lang="sql">
{`-- Example: Profile Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone" 
  ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" 
  ON public.profiles FOR UPDATE USING (auth.uid() = user_id);`}
      </CodeBlock>

      <DocH2 id="file-structure">Project Structure</DocH2>
      <DocP>
        A clean and modular project layout facilitates easy maintenance and future game additions.
      </DocP>
      <CodeBlock lang="bash">
{`src/
├── api/          # Demo and API data
├── components/   # Shared UI components
├── hooks/        # Custom React hooks (auth, maintenance)
├── lib/          # Constants, types, utilities
├── pages/        # Main application routes
└── index.css     # Global styles and design tokens`}
      </CodeBlock>
    </div>
  );
}
