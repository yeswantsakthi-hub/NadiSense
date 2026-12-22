import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { LanguageSelect } from './LanguagePicker';
import { Wordmark } from './Logo';
import { RingArt } from './RingArt';

/** Top of the sign-in and pairing screens: name and language, the threaded ring, the headline. */
export function Masthead({ title, subtitle, active }: { title?: ReactNode; subtitle?: ReactNode; active?: boolean }) {
  const { t } = useI18n();
  return (
    <header>
      <div className="flex h-16 items-center justify-between gap-4">
        <Wordmark />
        <LanguageSelect />
      </div>
      <RingArt active={active} className="bleed mt-2 h-[190px] sm:h-[220px]" />
      <h1 className="page-title mt-6">{title ?? t('app.tagline')}</h1>
      {subtitle && <p className="mt-2 text-[17px] text-label">{subtitle}</p>}
    </header>
  );
}
