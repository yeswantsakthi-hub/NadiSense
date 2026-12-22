/** NadiSense mark: the ring with the pulse running through it. */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="3 7 34 26" className={className}>
      <circle cx="21" cy="20" r="10.5" fill="none" stroke="var(--brand-fill)" strokeWidth="3.2" />
      <path
        d="M5 20h7.7l2.2-5 3.4 10 2.6-7.5 1.6 2.5H35"
        fill="none"
        stroke="var(--fg)"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className="h-7 w-9" />
      <span className="text-[20px] leading-none font-bold tracking-[-0.015em] text-fg">NadiSense</span>
    </span>
  );
}
