import type { ReactNode } from 'react';

interface Props {
  label: ReactNode;
  /** Small content on the right of the title (count, status). */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** A titled section. It sits straight on the page; space, not a box, separates it from the next. */
export function Panel({ label, aside, children, className = '' }: Props) {
  return (
    <section className={className}>
      <header className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="section-title">{label}</h2>
        {aside && <div className="tabular shrink-0 text-[15px] text-muted">{aside}</div>}
      </header>
      {children}
    </section>
  );
}

export type Tone = 'signal' | 'amber' | 'alert' | 'muted' | 'label';

export const TONE_TEXT: Record<Tone, string> = {
  signal: 'text-signal',
  amber: 'text-amber',
  alert: 'text-alert',
  muted: 'text-muted',
  label: 'text-label',
};

/** Short status word. Coloured text; only a rhythm flag is filled, and it carries a warning sign. */
export function Tag({ children, tone = 'muted' }: { children: ReactNode; tone?: Tone }) {
  if (tone === 'alert') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-fill px-3 py-0.5 text-[15px] font-semibold text-white">
        <span aria-hidden>⚠</span>
        {children}
      </span>
    );
  }
  return <span className={`shrink-0 text-[15px] font-medium ${TONE_TEXT[tone]}`}>{children}</span>;
}

/** One line of feedback under a form or button. */
export function Notice({ children, tone = 'ok', className = '' }: { children: ReactNode; tone?: 'ok' | 'error'; className?: string }) {
  if (!children) return null;
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`text-[15px] font-medium ${tone === 'error' ? 'text-alert' : 'text-signal'} ${className}`}>
      {children}
    </p>
  );
}
