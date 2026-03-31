import { DocH1, DocLead, DocH2, DocP, Step, CodeBlock, Callout, IC, Divider, DocTable } from '../components/DocComponents';

export default function GettingStartedPage() {
  return (
    <div className="space-y-8">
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

      <Step number={2} title="Run the SQL Schema">
        <DocP>
          In your Supabase sidebar, open the <b>SQL Editor</b> and click <b>"New Query"</b>. 
          Copy and paste the entire schema provided below to create the 6 core tables and RLS policies.
        </DocP>
        <Callout type="tip">
          The full SQL migration is also available in your project files at <IC>supabase/migrations/blkrayy_schema.sql</IC>.
        </Callout>
        <CodeBlock lang="sql">
{`-- Create tables for BLKRAYY HUB
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- PROFILES TABLE
CREATE TABLE public.profiles (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  username TEXT NOT NULL UNIQUE,
  total_score BIGINT DEFAULT 0 NOT NULL,
  playtime_seconds BIGINT DEFAULT 0 NOT NULL,
  rayy_coins NUMERIC(12,2) DEFAULT 100 NOT NULL,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'owner')) NOT NULL,
  is_banned BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- (Refer to Database Schema page for full SQL code)`}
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
{`VITE_SUPABASE_URL=https://uotdlsclevttdoggvbrp.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvdGRsc2NsZXZ0dGRvZ2d2YnJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ4Mzk1MDEsImV4cCI6MjA5MDQxNTUwMX0.bjmZSHYbfNfuPahI1EF9vPJJFc5KD3wbAh561kIzPXQ`}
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
