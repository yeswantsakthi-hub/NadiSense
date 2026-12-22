import { lazy, Suspense, useState } from 'react';
import { useAuthStore } from '../auth/authStore';
import { localDay, rollupByDay } from '../cloud/model';
import { DayTable } from '../components/DayTable';
import { Tag } from '../components/Panel';
import { Segmented } from '../components/Segmented';
import { sessionTrend } from '../dsp/trends';
import { useI18n } from '../i18n';
import { useSessions } from '../store/db';
import { useSensorStore } from '../store/sensorStore';

type Range = '7' | '30';
const DAY_MS = 86_400_000;
// Charts load on demand so the app starts fast.
const Trends = lazy(() => import('../components/Trends'));

/** Daily history from sessions stored on this phone. Works offline and without an account. */
export function History() {
  const { t } = useI18n();
  const account = useAuthStore((s) => s.account);
  const kind = useSensorStore((s) => s.kind);
  const [range, setRange] = useState<Range>('7');
  // Real-ring and simulated sessions are never mixed.
  const sessions = useSessions(kind === 'sim' ? 'mock' : 'ble');
  const since = localDay(Date.now() - (Number(range) - 1) * DAY_MS);
  const rows = rollupByDay(sessions.filter((s) => s.day >= since));
  const points = sessionTrend(sessions, new Date(`${since}T00:00:00`).getTime());

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<Range>
          legend={t('history.title')}
          hideLegend
          value={range}
          options={[
            { value: '7', label: t('history.days7') },
            { value: '30', label: t('history.days30') },
          ]}
          onChange={setRange}
        />
        <Tag tone="muted">{kind === 'sim' ? t('link.sim') : t('link.ringShort')}</Tag>
      </div>
      {rows.length === 0 ? (
        <p className="mt-12 max-w-[34ch] text-[20px] leading-snug font-medium text-label">{t('history.noneLocal')}</p>
      ) : (
        <>
          {points.length > 0 && (
            <Suspense fallback={<div className="mt-8 h-44" />}>
              <Trends points={points} />
            </Suspense>
          )}
          <div className="mt-12">
            <DayTable rows={rows} />
          </div>
        </>
      )}
      <p className="mt-8 text-[15px] text-muted">{t('history.onDevice')}</p>
      {account && (
        <a href="#/report" className="link mt-4 inline-flex min-h-11 items-center">
          {t('report.title')}
        </a>
      )}
    </div>
  );
}
