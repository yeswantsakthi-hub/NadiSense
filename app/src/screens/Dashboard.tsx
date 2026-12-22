import type { ReactNode } from 'react';
import { BeatStrip } from '../components/BeatStrip';
import { Fingers } from '../components/Fingers';
import { LeafStrip } from '../components/Leaf';
import { temperatureBaseline, temperatureDrift } from '../dsp/baseline';
import { analyseRhythm, type RhythmResult } from '../dsp/rhythm';
import { useI18n, type MessageKey } from '../i18n';
import { useNow } from '../lib/useNow';
import { FINGER_ON, MIN_CONFIDENCE } from '../ring/contract';
import { readingState, shownVitals, type ReadingState } from '../ring/readings';
import { SimulatedRing, TOUR_STEPS } from '../ring/SimulatedRing';
import { useSessions } from '../store/db';
import { beatLog, useLiveStore } from '../store/liveStore';
import { useSensorStore } from '../store/sensorStore';

const STATUS: Record<ReadingState, { word: MessageKey; lead: MessageKey; tone: string }> = {
  ok: { word: 'c.live', lead: 'c.leadLive', tone: 'text-signal' },
  hold: { word: 'c.hold', lead: 'c.leadHold', tone: 'text-amber' },
  place: { word: 'c.place', lead: 'c.leadPlace', tone: 'text-fg' },
  'no-data': { word: 'c.noData', lead: 'c.leadNoData', tone: 'text-fg' },
};

const signed = (v: number, digits = 1) => {
  const r = Math.abs(v).toFixed(digits);
  return Number(r) === 0 ? `±${r}` : `${v > 0 ? '+' : '−'}${r}`;
};

/** Live screen: three fingers on the pulse, the heart rate, then the other three readings. */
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
  const s = STATUS[state];

  return (
    <div>
      <TourStrip rhythm={rhythm} />
      {rhythm.status === 'irregular' && <FlagBanner />}
      <PulseReading state={state} />

      <div className="mt-7 grid gap-x-16 gap-y-6 lg:mt-12 lg:grid-cols-2">
        <section aria-label={t('vital.hr')} className="flex items-end gap-5 lg:self-start lg:pt-6">
          <p className="shrink-0">
            <span className="sr-only">{t('vital.hr')} </span>
            <span className={`num block text-[clamp(7rem,36vw,12rem)] ${vitals.hrBpm === null ? 'num-empty' : ''}`}>{vitals.hrBpm ?? '––'}</span>
            <span className="mt-3 block text-[16px] leading-none text-label">bpm</span>
          </p>
          <div aria-live="polite" className="min-w-0 pb-7">
            <p className={`text-[22px] leading-tight font-bold ${s.tone}`}>{t(s.word)}</p>
            <p className="mt-1 text-[16px] leading-snug text-label">{t(state === 'hold' && !latest?.motion ? 'c.titleSettle' : s.lead)}</p>
          </div>
        </section>

        <div>
          <dl className="divide-y divide-line border-y border-line">
            <Row name={t('vital.spo2')}>
              <Value value={vitals.spo2Pct === null ? null : `${vitals.spo2Pct}`} unit="%" />
            </Row>
            <Row
              name={t('vital.temp')}
              note={
                temp === null
                  ? t('c.titlePlace')
                  : baseline.status === 'ready'
                    ? t('c.base', { v: baseline.celsius.toFixed(1) })
                    : t('home.baselineProgress', { n: baseline.sessions })
              }
            >
              <Value value={drift !== null ? signed(drift) : temp !== null ? temp.toFixed(1) : null} unit="°C" />
            </Row>
            <Row name={t('vital.rhythm')} note={t('app.disclaimer')}>
              <RhythmWord rhythm={rhythm} />
            </Row>
          </dl>
          <a href="#/details" className="btn btn-quiet mt-5 w-full sm:w-auto">
            {t('nav.details')}
          </a>
        </div>
      </div>
    </div>
  );
}

/** Three fingers on the leaf. Each stands for one reading check: it rests when passed, lifts when not. */
function PulseReading({ state }: { state: ReadingState }) {
  const { t } = useI18n();
  const latest = useLiveStore((s) => s.latest);
  const fingerOn = latest?.fingerStatus === FINGER_ON && state !== 'no-data';
  const pass: [boolean, boolean, boolean] = [
    fingerOn,
    fingerOn && (latest?.confidence ?? 0) >= MIN_CONFIDENCE,
    fingerOn && !latest?.motion,
  ];
  const checks: { short: MessageKey; full: MessageKey }[] = [
    { short: 'check.finger', full: 'c.b1' },
    { short: 'check.signal', full: 'c.b2' },
    { short: 'check.still', full: 'c.b3' },
  ];
  return (
    <section aria-label={t('status.aria')} className="-mx-2 -mt-5 lg:-mt-8">
      <Fingers down={pass} beat={latest?.beatSeq ?? 0} className="relative z-10 mx-auto w-[min(62vw,250px)] lg:w-[290px]" />
      <LeafStrip className="-mt-1.5 h-28 lg:h-44">
        <BeatStrip label={t('pulse.aria')} className="h-full" />
      </LeafStrip>
      <ul className="mx-auto mt-3 grid w-[min(84vw,340px)] grid-cols-3 text-center lg:w-[390px]">
        {checks.map((c, i) => (
          <li key={c.short} title={t(c.full)} className={`text-[16px] font-semibold ${pass[i] ? 'text-signal' : 'text-amber'}`}>
            <span aria-hidden>{pass[i] ? '✓' : '✕'} </span>
            <span className="sr-only">{pass[i] ? t('diag.ok') : '✕'} </span>
            {t(c.short)}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The only filled red band in the app: a possible irregular rhythm. */
function FlagBanner() {
  const { t } = useI18n();
  return (
    <section role="alert" className="bleed relative z-20 -mt-5 mb-5 bg-brand-fill text-white lg:-mt-8 lg:mb-8">
      <div className="mx-auto max-w-[1120px] px-5 py-4 lg:px-8">
        <h2 className="text-[21px] leading-tight font-bold">
          <span aria-hidden>⚠ </span>
          {t('rhythm.irregular')}
        </h2>
        <p className="mt-1.5 text-[16px] leading-snug">
          {t('c.bFlag1')}. {t('c.bFlag2')}.
        </p>
      </div>
    </section>
  );
}

function Row({ name, note, children }: { name: string; note?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <dt className="min-w-0">
        <span className="block text-[18px] font-semibold">{name}</span>
        {note && <span className="block text-[15px] leading-snug text-muted">{note}</span>}
      </dt>
      <dd className="shrink-0 text-right">{children}</dd>
    </div>
  );
}

function Value({ value, unit }: { value: string | null; unit: string }) {
  return (
    <span className="flex items-baseline gap-1">
      {/* The sign is set in the text face: the display face draws it as a hairline. */}
      {value && /^[+−±]/.test(value) && <span className="text-[28px] leading-none font-bold">{value[0]}</span>}
      <span className={`num text-[40px] ${value === null ? 'num-empty' : ''}`}>{value?.replace(/^[+−±]/, '') ?? '––'}</span>
      <span className="text-[16px] text-label">{unit}</span>
    </span>
  );
}

function RhythmWord({ rhythm }: { rhythm: RhythmResult }) {
  const { t } = useI18n();
  if (rhythm.status === 'collecting') {
    return (
      <span className="tabular text-[17px] text-label">
        {t('home.measuring')} {Math.round(rhythm.progress * 100)}%
      </span>
    );
  }
  const flagged = rhythm.status === 'irregular';
  return (
    <span className={`block max-w-[14rem] text-[20px] leading-tight font-bold ${flagged ? 'text-alert' : 'text-signal'}`}>
      {flagged && <span aria-hidden>⚠ </span>}
      <span className="inline-block first-letter:uppercase">{t(flagged ? 'rhythm.tagIrregular' : 'rhythm.tagRegular')}</span>
    </span>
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
    <section aria-label={t('tour.label')} className="bleed relative z-20 -mt-5 mb-5 bg-fg text-bg lg:-mt-8 lg:mb-8">
      <div className="mx-auto max-w-[1120px] px-5 py-3 lg:px-8">
        <p className="text-[17px] leading-snug font-semibold">{t(TOUR_TEXT[tour.step - 1]!)}</p>
        <p className="tabular text-[15px] opacity-80">
          {t('tour.step', { n: tour.step, total: TOUR_STEPS.length })}
          {last && rhythm.status === 'collecting' && ` (${Math.round(rhythm.progress * 100)}%)`}
        </p>
      </div>
    </section>
  );
}
