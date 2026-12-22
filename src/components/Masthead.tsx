import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { FingersOnLeaf } from './Fingers';
import { LanguageSelect } from './LanguagePicker';
import { Wordmark } from './Logo';

/** Top of the welcome and sign-in screens: name, language, and the hand on the pulse. */
export function Masthead({ title, searching, picture = true }: { title: ReactNode; searching?: boolean; picture?: boolean }) {
  return (
    <header>
      <div className="relative z-20 -mx-5 flex h-16 items-center justify-between gap-4 bg-bg px-5">
        <Wordmark />
        <LanguageSelect />
      </div>
      {picture && <FingersOnLeaf searching={searching} />}
      <h1 className="page-title mt-7">{title}</h1>
    </header>
  );
}

/** "Back to the list" link above the title of a page that sits under another one. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t('nav.main')}>
      <a href={href} className="-ml-1 inline-flex min-h-11 items-center gap-1 text-[16px] font-medium text-label hover:text-fg">
        <Chevron className="size-5 rotate-180" />
        {children}
      </a>
    </nav>
  );
}

export function Chevron({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
