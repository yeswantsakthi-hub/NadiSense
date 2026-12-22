import { useEffect, useState } from 'react';
import { readShare } from '../cloud/api';
import type { ShareSnapshot } from '../cloud/model';
import { DayTable } from '../components/DayTable';
import { LanguageSelect } from '../components/LanguagePicker';
import { Wordmark } from '../components/Logo';
import { Panel } from '../components/Panel';
import { useI18n, type MessageKey } from '../i18n';

/** Public, read-only page a doctor opens from a share link. No sign-in needed. */
export function ShareView({ token }: { token: string }) {
  const { t, date } = useI18n();
  const [state, setState] = useState<{ status: 'loading' } | { status: 'gone' } | { status: 'ready'; snap: ShareSnapshot }>({
    status: 'loading',
  });

  useEffect(() => {
    let alive = true;
    readShare(token).then((snap) => alive && setState(snap ? { status: 'ready', snap } : { status: 'gone' }));
    return () => {
      alive = false;
    };
  }, [token]);

  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-5 pb-10">
      <header className="flex h-16 items-center justify-between gap-4">
        <Wordmark />
        <LanguageSelect />
      </header>
      <h1 className="page-title mt-6">{t('share.viewerTitle')}</h1>

      <div className="mt-8 space-y-10">
        {state.status === 'loading' && <p className="text-sm text-muted">{t('history.loading')}</p>}
        {state.status === 'gone' && (
          <p className="text-[20px] font-medium text-label">{t('share.invalid')}</p>
        )}
        {state.status === 'ready' && (
          <>
            <Panel label={t('share.patient')} aside={<span>{t('share.generated', { date: date(state.snap.generatedAt) })}</span>}>
              <p className="text-lg font-semibold">{state.snap.name}</p>
              <p className="text-label">
                {[
                  state.snap.age !== null ? t('share.ageYears', { age: state.snap.age }) : null,
                  state.snap.sex !== 'unsaid' ? t(`profile.${state.snap.sex}` as MessageKey) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </Panel>
            <Panel label={t('history.days7')}>
              {state.snap.days.length ? (
                <DayTable rows={state.snap.days} />
              ) : (
                <p className="text-label">{t('history.none')}</p>
              )}
            </Panel>
          </>
        )}
        <p className="max-w-[60ch] text-[15px] text-label">{t('share.disclaimer')}</p>
      </div>
    </div>
  );
}
