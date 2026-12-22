/** NadiSense mark: three alta-dyed fingertips resting on a pulse. */
export function LogoMark({ className = 'h-8 w-9' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 36 32" className={className}>
      <path d="M4 0h7.6v12.5a3.8 3.8 0 0 1-7.6 0ZM14.2 0h7.6v15a3.8 3.8 0 0 1-7.6 0ZM24.4 0H32v13.5a3.8 3.8 0 0 1-7.6 0Z" fill="var(--alta)" />
      <path d="M1 27.5h10l2.6-5 4 8.5 2.9-6 1.5 2.5h13" fill="none" stroke="var(--fg)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="wordmark">NadiSense</span>
    </span>
  );
}
