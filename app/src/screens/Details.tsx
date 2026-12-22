import { EventLog } from '../components/EventLog';
import { Panel } from '../components/Panel';
import { analyseRhythm, NRMSSD_FLAG, PNN50_FLAG } from '../dsp/rhythm';
import { useI18n } from '../i18n';
import { useNow } from '../lib/useNow';
import { beatLog } from '../store/liveStore';

/** Behind the Pulse screen: how the rhythm was judged, and what the ring has reported. */
export function Details() {
  return (
    <div className="space-y-12">
      <RhythmAnalysis />
      <EventLog />
    </div>
  );
}

/** The numbers behind the rhythm screen, as bars against the flag limits. */
function RhythmAnalysis() {
  const { t } = useI18n();
  const rhythm = analyseRhythm(beatLog, useNow(1000));
  if (rhythm.status === 'collecting') {
    return (
      <Panel label={t('c.analysis')} aside={`${Math.round(rhythm.progress * 100)}%`}>
        <Bar frac={rhythm.progress} />
        <p className="mt-3 text-[15px] text-muted">{t('rhythm.window')}</p>
      </Panel>
    );
  }
  const ratio = rhythm.rmssdMs / rhythm.meanRrMs;
  const rows = [
    { name: 'pNN50', limit: `${PNN50_FLAG}%`, score: `${rhythm.pnn50}%`, frac: rhythm.pnn50 / 100, mark: PNN50_FLAG / 100, over: rhythm.pnn50 >= PNN50_FLAG },
    { name: 'RMSSD / RR', limit: `${NRMSSD_FLAG}`, score: ratio.toFixed(2), frac: ratio / 0.4, mark: NRMSSD_FLAG / 0.4, over: ratio >= NRMSSD_FLAG },
  ];
  const flagged = rhythm.status === 'irregular';
  return (
    <Panel label={t('c.analysis')}>
      {flagged && (
        <p className="mb-5">
          <span className="block text-[19px] font-bold text-alert">⚠ {t('rhythm.irregular')}</span>
          {t('c.leadFlag')}
        </p>
      )}
      <ul className="space-y-6">
        {rows.map((r) => (
          <li key={r.name}>
            <div className="flex items-baseline gap-3 text-[17px]">
              <span className="font-semibold">{r.name}</span>
              <span className="text-[15px] text-muted">
                {t('c.rule')} {r.limit}
              </span>
              <span className={`tabular ml-auto font-bold ${r.over ? 'text-alert' : ''}`}>{r.score}</span>
            </div>
            <Bar frac={r.frac} mark={r.mark} over={r.over} />
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[15px] text-muted">{t('rhythm.window')}</p>
      <p className="mt-1 text-[15px] text-muted">{t('app.disclaimer')}</p>
    </Panel>
  );
}

function Bar({ frac, mark, over = false }: { frac: number; mark?: number; over?: boolean }) {
  return (
    <div aria-hidden className="relative mt-2 h-2 bg-panel-3">
      <div className={`h-full ${over ? 'bg-alert' : 'bg-fg'}`} style={{ width: `${Math.min(1, frac) * 100}%` }} />
      {mark !== undefined && <span className="absolute -top-1.5 h-5 w-[3px] bg-amber" style={{ left: `${mark * 100}%` }} />}
    </div>
  );
}
