import React from 'react';
import { AlertTriangle, Info, Lightbulb, CheckCircle } from 'lucide-react';

// ── Section heading ───────────────────────────────────
export function DocH1({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="text-4xl font-bold mb-3 text-foreground"
      style={{ fontFamily: 'Rajdhani, sans-serif', letterSpacing: '-0.01em' }}>
      {children}
    </h1>
  );
}

export function DocH2({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-2xl font-bold mt-12 mb-4 text-foreground scroll-mt-20"
      style={{ fontFamily: 'Rajdhani, sans-serif' }}>
      {children}
    </h2>
  );
}

export function DocH3({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h3 id={id} className="text-lg font-bold mt-8 mb-3 text-foreground scroll-mt-20">
      {children}
    </h3>
  );
}

export function DocP({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground leading-relaxed mb-4">{children}</p>;
}

export function DocLead({ children }: { children: React.ReactNode }) {
  return <p className="text-lg text-muted-foreground leading-relaxed mb-6">{children}</p>;
}

// ── Code block ────────────────────────────────────────
export function CodeBlock({ children, lang = '' }: { children: string; lang?: string }) {
  const [copied, setCopied] = React.useState(false);
  const copy = () => {
    navigator.clipboard.writeText(children.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="relative group mb-6">
      <div className="flex items-center justify-between px-4 py-2 rounded-t-xl border border-b-0 border-border/50"
        style={{ background: 'oklch(0.14 0.025 250)' }}>
        <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">{lang || 'code'}</span>
        <button onClick={copy}
          className="text-[10px] text-muted-foreground hover:text-foreground transition-colors px-2 py-0.5 rounded bg-muted/30">
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <pre className="!rounded-t-none !rounded-b-xl !mt-0 !border-t-0">
        <code>{children.trim()}</code>
      </pre>
    </div>
  );
}

// ── Inline code ───────────────────────────────────────
export function IC({ children }: { children: React.ReactNode }) {
  return <code>{children}</code>;
}

// ── Callout boxes ─────────────────────────────────────
type CalloutType = 'note' | 'warning' | 'tip' | 'success';

export function Callout({ type = 'note', children }: { type?: CalloutType; children: React.ReactNode }) {
  const styles: Record<CalloutType, { bg: string; border: string; icon: React.ReactNode; label: string }> = {
    note:    { bg: 'oklch(0.65 0.28 270 / 0.07)', border: 'oklch(0.65 0.28 270 / 0.35)', icon: <Info className="w-4 h-4 text-primary" />, label: 'Note' },
    warning: { bg: 'oklch(0.75 0.18 60 / 0.08)',  border: 'oklch(0.75 0.18 60 / 0.40)',  icon: <AlertTriangle className="w-4 h-4" style={{ color: 'oklch(0.75 0.18 60)' }} />, label: 'Warning' },
    tip:     { bg: 'oklch(0.72 0.22 190 / 0.07)', border: 'oklch(0.72 0.22 190 / 0.35)', icon: <Lightbulb className="w-4 h-4 text-accent" />, label: 'Tip' },
    success: { bg: 'oklch(0.70 0.18 160 / 0.08)', border: 'oklch(0.70 0.18 160 / 0.35)', icon: <CheckCircle className="w-4 h-4" style={{ color: 'oklch(0.70 0.18 160)' }} />, label: 'Done' },
  };
  const s = styles[type];
  return (
    <div className="flex gap-3 p-4 rounded-xl border mb-5 text-sm text-muted-foreground leading-relaxed"
      style={{ background: s.bg, borderColor: s.border }}>
      <div className="flex-shrink-0 mt-0.5">{s.icon}</div>
      <div>
        <span className="font-bold text-foreground mr-2">{s.label}:</span>
        {children}
      </div>
    </div>
  );
}

// ── Table ─────────────────────────────────────────────
export function DocTable({ headers, rows }: { headers: string[]; rows: (string | React.ReactNode)[][] }) {
  return (
    <div className="overflow-x-auto mb-6 rounded-xl border border-border/50">
      <table className="w-full text-sm">
        <thead>
          <tr style={{ background: 'oklch(0.16 0.03 250)' }}>
            {headers.map((h, i) => (
              <th key={i} className="px-4 py-3 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/40">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border/20 last:border-0 hover:bg-muted/10 transition-colors">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 text-muted-foreground align-top">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Feature badge ─────────────────────────────────────
export function Badge({ children, color = 'primary' }: { children: React.ReactNode; color?: 'primary' | 'accent' | 'green' | 'orange' }) {
  const styles: Record<string, string> = {
    primary: 'oklch(0.65 0.28 270)',
    accent:  'oklch(0.72 0.22 190)',
    green:   'oklch(0.70 0.18 160)',
    orange:  'oklch(0.75 0.18 60)',
  };
  const c = styles[color];
  return (
    <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full mr-1.5 mb-1"
      style={{ background: `${c} / 0.12)`.replace('/', '(').replace('oklch(', 'oklch('), color: c, border: `1px solid ${c}`.replace(/\)$/, ' / 0.3)') }}>
      {/* simpler approach: */}
      {children}
    </span>
  );
}

// ── Step marker ───────────────────────────────────────
export function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 mb-8">
      <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-primary-foreground mt-0.5"
        style={{ background: 'linear-gradient(135deg, oklch(0.65 0.28 270), oklch(0.55 0.28 285))', minWidth: '2rem' }}>
        {number}
      </div>
      <div className="flex-1">
        <h4 className="text-base font-bold text-foreground mb-2">{title}</h4>
        <div>{children}</div>
      </div>
    </div>
  );
}

// ── Divider ───────────────────────────────────────────
export function Divider() {
  return <hr className="border-border/30 my-10" />;
}

// ── Feature card ──────────────────────────────────────
export function FeatureCard({ icon, title, description, tag }: {
  icon: React.ReactNode;
  title: string;
  description: string;
  tag?: string;
}) {
  return (
    <div className="p-5 rounded-xl border border-border/40 hover:border-primary/30 transition-all duration-200"
      style={{ background: 'oklch(0.15 0.028 250)', boxShadow: '0 2px 10px oklch(0 0 0 / 0.2)' }}>
      <div className="flex items-start justify-between mb-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center"
          style={{ background: 'oklch(0.65 0.28 270 / 0.12)', border: '1px solid oklch(0.65 0.28 270 / 0.25)' }}>
          {icon}
        </div>
        {tag && (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
            style={{ background: 'oklch(0.72 0.22 190 / 0.12)', color: 'oklch(0.72 0.22 190)', border: '1px solid oklch(0.72 0.22 190 / 0.25)' }}>
            {tag}
          </span>
        )}
      </div>
      <h3 className="text-sm font-bold text-foreground mb-1.5">{title}</h3>
      <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}

// ── Schema column card ────────────────────────────────
export function ColumnDef({ name, type, nullable, description, extra }: {
  name: string;
  type: string;
  nullable?: boolean;
  description: string;
  extra?: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-2 py-3 border-b border-border/20 last:border-0">
      <div className="sm:w-44 flex-shrink-0">
        <code className="text-xs text-primary">{name}</code>
      </div>
      <div className="sm:w-32 flex-shrink-0">
        <code className="text-xs text-accent">{type}</code>
      </div>
      <div className="flex-1">
        <p className="text-xs text-muted-foreground">{description}</p>
        {extra && <p className="text-[10px] text-muted-foreground/60 mt-0.5">{extra}</p>}
      </div>
      {!nullable && (
        <span className="text-[10px] px-1.5 py-0.5 rounded font-mono flex-shrink-0"
          style={{ background: 'oklch(0.65 0.28 270 / 0.10)', color: 'oklch(0.65 0.28 270)', border: '1px solid oklch(0.65 0.28 270 / 0.2)' }}>
          NOT NULL
        </span>
      )}
    </div>
  );
}
