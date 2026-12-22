import { BeatStrip } from '../components/BeatStrip';
import { EventLog } from '../components/EventLog';
import { CheckIcon } from '../components/icons';
import { Panel, TONE_TEXT, type Tone } from '../components/Panel';
import { temperatureBaseline, temperatureDrift } from '../dsp/baseline';
import { analyseRhythm, NRMSSD_FLAG, PNN50_FLAG, type RhythmResult } from '../dsp/rhythm';
import { useI18n, type MessageKey } from '../i18n';
import { useNow } from '../lib/useNow';
import { FINGER_ON, MIN_CONFIDENCE } from '../ring/contract';
import { readingState, shownVitals, type ReadingState } from '../ring/readings';
import { SimulatedRing, TOUR_STEPS } from '../ring/SimulatedRing';
import { useSessions, useValidations } from '../store/db';
import { beatLog, packetLog, useLiveStore } from '../store/liveStore';
import { useSensorStore } from '../store/sensorStore';
import { isTrustworthy, summarize } from '../validation/model';

const STATUS: Record<ReadingState, { word: MessageKey; lead: MessageKey; tone: Tone; dot: string }> = {
  ok: { word: 'c.live', lead: 'c.leadLive', tone: 'signal', dot: 'bg-signal' },
  hold: { word: 'c.hold', lead: 'c.leadHold', tone: 'amber', dot: 'bg-amber' },
  place: { word: 'c.place', lead: 'c.leadPlace', tone: 'label', dot: 'bg-muted' },
  'no-data': { word: 'c.noData', lead: 'c.leadNoData', tone: 'label', dot: 'bg-muted' },
};

/** Why there is no reading right now; a paused reading names the real cause. */
function pausedReason(state: ReadingState, moving: boolean): MessageKey {
  if (state === 'place') return 'c.titlePlace';
  if (state === 'no-data') return 'c.titleNoData';
  return moving ? 'c.titleHold' : 'c.titleSettle';
}

const signed = (v: number, digits = 1) => {
  const r = Math.abs(v).toFixed(digits);
  return Number(r) === 0 ? r : `${v > 0 ? '+' : '−'}${r}`;
};

/** Live screen: the heart rate, the pulse trace from edge to edge, then everything else as plain rows. */
export function Dashboard() {
  const { t } = useI18n();
  const now = useNow(500);
  const kind = useSensorStore((s) => s.kind);
  const { latest, lastPacketAt } = useLiveStore();
  const state = readingState(latest, lastPacketAt, now);
  // Every number on this screen goes through the reading gate, with or without a rhythm flag.
  const vitals = shownVitals(latest, lastPacketAt, now);
  const rhythm = analyseRhythm(beatLog, now);
  const fingerOn = latest?.fingerStatus === FINGER_ON && state !== 'no-data';

  const baseline = temperatureBaseline(useSessions(kind === 'sim' ? 'mock' : 'ble'));
  const temp = fingerOn ? (latest?.skinTempC ?? null) : null;
  const drift = temp !== null && baseline.status === 'ready' ? temperatureDrift(temp, baseline.celsius) : null;
  const recent = packetLog.filter((r) => r.at > now - 10 * 60_000);
  const paused = t(pausedReason(state, !!latest?.motion));

  return (
    <div>
      <TourStrip rhythm={rhythm} />
      {rhythm.status === 'irregular' && <FlagBanner />}
      <Reading state={state} hr={vitals.hrBpm} />

      <div className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <ul className="divide-y divide-line">
          <VitalRow
            name={t('vital.spo2')}
            note={vitals.spo2Pct === null ? paused : null}
            value={vitals.spo2Pct === null ? null : `${vitals.spo2Pct}`}
            unit="%"
            series={recent.filter((r) => isTrustworthy(r.p) && r.p.spo2Pct !== null).map((r) => r.p.spo2Pct!)}
            minSpan={6}
          />
          <VitalRow
            name={t('vital.temp')}
            note={
              temp === null
                ? t('c.titlePlace')
                : baseline.status === 'ready'
                  ? t('c.base', { v: baseline.celsius.toFixed(1) })
                  : t('home.baselineProgress', { n: baseline.sessions })
            }
            value={drift !== null ? signed(drift) : temp !== null ? temp.toFixed(1) : null}
            unit="°C"
            series={recent.filter((r) => r.p.fingerStatus === FINGER_ON && r.p.skinTempC !== null).map((r) => r.p.skinTempC!)}
            minSpan={1}
          />
          <RhythmRow rhythm={rhythm} />
        </ul>

        <div className="space-y-12">
          <RhythmAnalysis rhythm={rhythm} />
          <EventLog />
          <ValidationShortcut />
        </div>
      </div>
    </div>
  );
}

/** The only filled red block in the app: a possible irregular rhythm. */
function FlagBanner() {
  const { t } = useI18n();
  return (
    <section role="alert" className="bleed mb-6 bg-brand-fill text-white">
      <div className="mx-auto max-w-[1120px] px-5 py-5 lg:px-8">
        <h2 className="text-[22px] leading-tight font-bold">
          <span aria-hidden>⚠ </span>
          {t('rhythm.irregular')}
        </h2>
        <p className="mt-1.5 text-[16px]">{t('c.leadFlag')}</p>
        <p className="mt-1 text-[16px]">{t('c.bFlag1')}. {t('c.bFlag2')}.</p>
      </div>
    </section>
  );
}

/** Status, the heart rate as large as the phone allows, the live trace, and the reading checks. */
function Reading({ state, hr }: { state: ReadingState; hr: number | null }) {
  const { t } = useI18n();
  const latest = useLiveStore((s) => s.latest);
  const s = STATUS[state];
  const fingerOn = latest?.fingerStatus === FINGER_ON && state !== 'no-data';
  const checks: { key: MessageKey; pass: boolean }[] = [
    { key: 'c.b1', pass: fingerOn },
    { key: 'c.b2', pass: fingerOn && (latest?.confidence ?? 0) >= MIN_CONFIDENCE },
    { key: 'c.b3', pass: fingerOn && !latest?.motion },
  ];

  return (
    <section aria-label={t('status.aria')} className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-16">
      <div className="flex items-end justify-between gap-6">
        <div>
          <h1 className="label">{t('vital.hr')}</h1>
          <p className="mt-4 flex items-end gap-3">
            <span className={`num text-[clamp(9rem,46vw,15rem)] ${hr === null ? '!font-normal text-line-strong' : 'text-fg'}`}>{hr ?? '––'}</span>
            <span className="pb-1 text-[20px] leading-none text-label">bpm</span>
          </p>
        </div>
        <p aria-live="polite" className={`flex items-center gap-2 self-start text-[17px] font-semibold ${TONE_TEXT[s.tone]}`}>
          <span aria-hidden className={`size-2.5 rounded-full ${s.dot}`} />
          {t(s.word)}
        </p>
      </div>

      <figure className="mt-5 min-w-0 lg:order-last lg:col-span-2">
        <div className="bleed">
          <BeatStrip label={t('pulse.aria')} className="h-36 lg:h-56" />
        </div>
        <figcaption className="mt-2 text-[15px] text-muted">{t('c.chart')}</figcaption>
      </figure>

      <div className="mt-5 lg:mt-0 lg:self-end">
        <p className="text-[18px] font-semibold">{t(s.lead)}</p>
        {state !== 'no-data' && (
          <ul className="mt-2 flex flex-col gap-x-6 gap-y-1 sm:flex-row lg:flex-col">
            {checks.map((c) => (
              <li key={c.key} className={`flex items-center gap-2 text-[16px] ${c.pass ? 'text-label' : 'font-medium text-amber'}`}>
                {c.pass ? (
                  <CheckIcon className="size-[18px] shrink-0 text-signal" />
                ) : (
                  <span aria-hidden className="grid size-[18px] shrink-0 place-items-center">
                    <span className="h-0.5 w-3 bg-amber" />
                  </span>
                )}
                <span className="sr-only">{c.pass ? '✓' : '✗'}</span>
                {t(c.key)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function VitalRow(p: { name: string; note: string | null; value: string | null; unit: string; series: number[]; minSpan: number }) {
  return (
    <li className="flex items-center gap-4 py-5 first:pt-0">
      <div className="min-w-0 flex-1">
        <h2 className="text-[18px] font-semibold">{p.name}</h2>
        {p.note && <p className="mt-0.5 text-[15px] text-muted">{p.note}</p>}
      </div>
      <Sparkline values={p.series} minSpan={p.minSpan} />
      <p className="flex min-w-[6.5rem] items-baseline justify-end gap-1">
        <span className={`num text-[52px] ${p.value === null ? '!font-normal text-line-strong' : ''}`}>{p.value ?? '––'}</span>
        <span className="text-[16px] text-label">{p.unit}</span>
      </p>
    </li>
  );
}

/** Last ten minutes. The scale never zooms in past `minSpan`, so sensor noise doesn't look like a trend. */
function Sparkline({ values, minSpan }: { values: number[]; minSpan: number }) {
  const W = 88;
  const H = 32;
  const step = Math.max(1, Math.floor(values.length / 44));
  const v = values.filter((_, i) => i % step === 0);
  if (v.length < 4) return null;
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const span = Math.max(minSpan, hi - lo);
  const floor = (lo + hi - span) / 2;
  const d = v.map((y, i) => `${i ? 'L' : 'M'}${((i / (v.length - 1)) * W).toFixed(1)},${(H - 2 - ((y - floor) / span) * (H - 4)).toFixed(1)}`).join('');
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className="hidden h-8 w-[88px] shrink-0 min-[360px]:block">
      <path d={d} fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function RhythmRow({ rhythm }: { rhythm: RhythmResult }) {
  const { t } = useI18n();
  const flagged = rhythm.status === 'irregular';
  return (
    <li className="py-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[18px] font-semibold">{t('vital.rhythm')}</h2>
        {rhythm.status === 'collecting' ? (
          <p className="tabular text-[18px] text-label">
            {t('home.measuring')} {Math.round(rhythm.progress * 100)}%
          </p>
        ) : (
          <p className={`text-[22px] leading-tight font-bold ${flagged ? 'text-alert' : 'text-signal'}`}>
            {flagged && <span aria-hidden>⚠ </span>}
            <span className="inline-block first-letter:uppercase">{t(flagged ? 'rhythm.tagIrregular' : 'rhythm.tagRegular')}</span>
          </p>
        )}
      </div>
      {rhythm.status === 'collecting' && (
        <div aria-hidden className="mt-3 mb-2 h-1.5 rounded-full bg-panel-2">
          <div className="h-full rounded-full bg-fg" style={{ width: `${rhythm.progress * 100}%` }} />
        </div>
      )}
      <p className="mt-0.5 text-[15px] text-muted">{t('rhythm.window')}</p>
      <p className="mt-2 text-[15px] text-muted">{t('app.disclaimer')}</p>
    </li>
  );
}

/** The numbers behind the rhythm screen, as bars against the flag limits. */
function RhythmAnalysis({ rhythm }: { rhythm: RhythmResult }) {
  const { t } = useI18n();
  if (rhythm.status === 'collecting') return null;
  const ratio = rhythm.rmssdMs / rhythm.meanRrMs;
  const rows = [
    { name: 'pNN50', limit: `${PNN50_FLAG}%`, score: `${rhythm.pnn50}%`, frac: rhythm.pnn50 / 100, mark: PNN50_FLAG / 100, over: rhythm.pnn50 >= PNN50_FLAG },
    { name: 'RMSSD / RR', limit: `${NRMSSD_FLAG}`, score: ratio.toFixed(2), frac: ratio / 0.4, mark: NRMSSD_FLAG / 0.4, over: ratio >= NRMSSD_FLAG },
  ];
  return (
    <Panel label={t('c.analysis')}>
      <ul className="space-y-5">
        {rows.map((r) => (
          <li key={r.name}>
            <div className="flex items-baseline gap-3 text-[16px]">
              <span className="font-medium">{r.name}</span>
              <span className="text-[15px] text-muted">
                {t('c.rule')} {r.limit}
              </span>
              <span className={`tabular ml-auto font-semibold ${r.over ? 'text-alert' : ''}`}>{r.score}</span>
            </div>
            <div className="relative mt-2 h-1.5 rounded-full bg-panel-2">
              <div className={`h-full rounded-full ${r.over ? 'bg-alert' : 'bg-fg'}`} style={{ width: `${Math.min(1, r.frac) * 100}%` }} />
              <span aria-hidden className="absolute -top-1.5 h-[18px] w-0.5 bg-amber" style={{ left: `${r.mark * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const TOUR_TEXT: MessageKey[] = ['tour.s1', 'tour.s2', 'tour.s3', 'tour.s4'];

/** Labels the demo tour on screen (for the demo video): which step is running and what it shows. */
function TourStrip({ rhythm }: { rhythm: RhythmResult }) {
  const { t } = useI18n();
  const source = useSensorStore((s) => s.source);
  useNow(500);
  const tour = source instanceof SimulatedRing ? source.tourStatus() : null;
  if (!tour) return null;
  const last = tour.step === TOUR_STEPS.length;
  return (
    <section aria-label={t('tour.label')} className="mb-7">
      <ol aria-hidden className="grid grid-cols-4 gap-1.5">
        {TOUR_STEPS.map((_, i) => (
          <li key={i} className={`h-1 rounded-full ${i < tour.step ? 'bg-fg' : 'bg-panel-3'}`} />
        ))}
      </ol>
      <p className="mt-2.5 text-[17px] font-semibold">{t(TOUR_TEXT[tour.step - 1]!)}</p>
      <p className="tabular text-[15px] text-muted">
        {t('tour.step', { n: tour.step, total: TOUR_STEPS.length })}
        {last && rhythm.status === 'collecting' && ` (${Math.round(rhythm.progress * 100)}%)`}
      </p>
    </section>
  );
}

/** The latest validation session, and the way to start another. */
function ValidationShortcut() {
  const { t } = useI18n();
  const last = useValidations()[0];
  const s = last ? summarize(last) : null;
  return (
    <Panel label={t('c.validation')}>
      <a href="#/validate" className="link">
        {last && s ? t('c.lastVal', { id: last.volunteerId, hr: s.hr.diff ?? '––', spo2: s.spo2.diff ?? '––' }) : t('c.noValidation')}
      </a>
    </Panel>
  );
}
