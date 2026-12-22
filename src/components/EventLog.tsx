import { SIM_SCENARIOS, type SimScenario } from '../ring/SimulatedRing';
import { useI18n, type Vars } from '../i18n';
import { clockTime } from '../lib/format';
import { useLiveStore, type EventLevel } from '../store/liveStore';
import { scenarioKey } from '../store/sensorStore';
import { Panel } from './Panel';

const DOT: Record<EventLevel, string> = { live: 'bg-signal', info: 'bg-muted', motion: 'bg-amber', alert: 'bg-alert' };

export function EventLog() {
  const { t } = useI18n();
  const events = useLiveStore((s) => s.events);

  // Scenario names are stored as ids and translated here, like the rest of the entry.
  const localise = (vars?: Vars): Vars | undefined => {
    const scenario = vars?.scenario;
    if (typeof scenario === 'string' && SIM_SCENARIOS.includes(scenario as SimScenario)) {
      return { ...vars, scenario: t(scenarioKey(scenario as SimScenario)) };
    }
    return vars;
  };

  return (
    <Panel label={t('log.title')}>
      {events.length === 0 ? (
        <p className="text-label">{t('log.empty')}</p>
      ) : (
        <ol className="max-h-80 space-y-2.5 overflow-y-auto">
          {events.map((e) => (
            <li key={e.id} className="flex items-baseline gap-3 text-[16px]">
              <time className="tabular shrink-0 text-[15px] text-muted">{clockTime(e.at)}</time>
              <p className="min-w-0 flex-1">
                {t(e.key, localise(e.vars))}
                <span className="sr-only">
                  {', '}
                  {e.source === 'SYSTEM' ? t('log.SYSTEM') : e.source} {t(`level.${e.level}`)}
                </span>
              </p>
              <span aria-hidden className={`size-2 shrink-0 self-center rounded-full ${DOT[e.level]}`} />
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
