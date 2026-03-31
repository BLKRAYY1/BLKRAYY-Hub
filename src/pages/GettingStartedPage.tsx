import { DocH1, DocLead, DocH2, DocP, Step, CodeBlock, Callout, IC, Divider, DocTable } from '../components/DocComponents';

export default function GettingStartedPage() {
  return (
    <div className="space-y-8 pb-20">
      <DocH1>Getting Started</DocH1>
      <DocLead>
        Connect your BLKRAYY HUB instance to a Supabase project and activate the live gaming economy.
      </DocLead>

      <Step number={1} title="Create your Supabase Project">
        <DocP>
          Go to <a href="https://supabase.com" target="_blank" className="text-primary font-bold hover:underline">Supabase.com</a> and sign in.
          Create a new project named <IC>BLKRAYY HUB</IC>. Select your region and set a strong database password.
        </DocP>
      </Step>

      <Step number={2} title="Run the V2 Expansion Migration">
        <DocP>
          In your Supabase sidebar, open the <b>SQL Editor</b> and click <b>"New Query"</b>.
          Copy and paste the entire schema provided in <IC>supabase/migrations/expansion_v2_schema.sql</IC> to create all tables, including shop items, clans, and chat.
        </DocP>
        <Callout type="tip">
          The V2 expansion includes Row-Level Security (RLS) policies and real-time publication for all tables.
        </Callout>
        <CodeBlock lang="sql">
{`-- V2 EXPANSION MIGRATION
-- Run this in your Supabase SQL Editor
-- This adds Shop, Clans, Chat, and Achievements

-- (Refer to Database Schema page for table structures)`}
        </CodeBlock>
      </Step>

      <Step number={3} title="Disable Email Confirmation (Testing)">
        <DocP>
          For local development or quick testing, disable email confirmation so you can sign up and log in instantly.
        </DocP>
        <Callout type="warning">
          Only disable this for testing. For production, you should use confirmed emails.
        </Callout>
        <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 mb-4 ml-2">
          <li>Authentication &rarr; Providers &rarr; Email</li>
          <li>Turn <b>OFF</b> "Confirm email"</li>
          <li>Click <b>Save</b></li>
        </ul>
      </Step>

      <Step number={4} title="Update Environment Variables">
        <DocP>
          In Supabase, go to <b>Project Settings &rarr; API</b> and copy your <b>Project URL</b> and <b>anon public key</b>.
          Paste them into your <IC>.env</IC> file.
        </DocP>
        <CodeBlock lang="env">
{`VITE_SUPABASE_URL=https://uotdlsclvttdoggvbrp.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvdGRsc2NsdnR0ZG9nZ3ZicnAiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTc3NDgzOTUwMSwiZXhwIjoyMDkwNDE1NTAxfQ.bjmZSHYbfNfuPahI1EF9vPJJFc5KD3wbAh561kIzPXQ`}
        </CodeBlock>
      </Step>

      <Step number={5} title="Unlock Owner Access">
        <DocP>
          The platform automatically grants the <IC>owner</IC> role based on a specific email.
          Register your account using the email defined in your <IC>src/lib/index.ts</IC> file (default: <IC>owner@blkrayy.com</IC>).
        </DocP>
        <Callout type="success">
          Once logged in, a <b>🛡️ Shield Icon</b> will appear in the top header, granting you access to the Admin Panel.
        </Callout>
      </Step>

      <Divider />

      <DocH2 id="deployment">Deployment Configuration</DocH2>
      <DocP>
        BLKRAYY HUB is optimized for modern deployment platforms. Ensure your build settings are configured correctly:
      </DocP>
      <DocTable
        headers={['Setting', 'Value']}
        rows={[
          ['Build Command', <IC>npm run build</IC>],
          ['Output Directory', <IC>dist</IC>],
          ['Node Version', <IC>18.x</IC>],
          ['Framework', <IC>Vite</IC>],
        ]}
      />
    </div>
  );
}
