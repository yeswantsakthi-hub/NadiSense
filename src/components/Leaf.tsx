import type { ReactNode } from 'react';
import type { DayRow } from '../cloud/model';
import { useI18n } from '../i18n';

/** One palm leaf laid sideways, with a string hole at each end. The pulse is written on it. */
export function LeafStrip({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`leaf relative px-10 py-3 ${className}`}>
      <span aria-hidden className="leaf-hole left-3.5" />
      <span aria-hidden className="leaf-hole right-3.5" />
      {children}
    </div>
  );
}

/** Days as a palm-leaf manuscript: one leaf a day, newest on top, held together by a cord. */
export function LeafBundle({ rows }: { rows: DayRow[] }) {
  const { t, date } = useI18n();
  return (
    <ol className="relative space-y-2">
      <span aria-hidden className="absolute -top-3 -bottom-5 left-[25px] z-10 w-[3px] rounded-full bg-cord" />
      {rows.map((r) => (
        <li key={r.day} className="leaf relative py-3.5 pr-5 pl-14">
          <span aria-hidden className="leaf-hole left-[18px]" />
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[17px] font-semibold">{date(r.day)}</h2>
            <p className="tabular shrink-0 text-[15px] text-label">{t('val.minutes', { n: r.minutes })}</p>
          </div>
          <dl className="mt-2 grid grid-cols-3 gap-2">
            <Figure name={t('history.hr')} value={r.hrAvg != null ? `${r.hrAvg}` : null} />
            <Figure name="SpO₂" value={r.spo2Avg != null ? `${r.spo2Avg}%` : null} />
            <Figure name={t('history.temp')} value={r.tempAvg != null ? `${r.tempAvg.toFixed(1)}°` : null} />
          </dl>
          {r.irregular > 0 && (
            <p className="mt-2 font-semibold text-alert">
              <span aria-hidden>⚠ </span>
              <span className="inline-block first-letter:uppercase">{t('rhythm.tagIrregular')}</span>
              {r.irregular > 1 && ` (${r.irregular})`}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

function Figure({ name, value }: { name: string; value: string | null }) {
  return (
    <div>
      <dt className="text-[14px] text-label">{name}</dt>
      <dd className={`num mt-2 text-[30px] ${value === null ? 'num-empty' : ''}`}>{value ?? '––'}</dd>
    </div>
  );
}
