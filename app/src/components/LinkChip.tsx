import { useI18n, type MessageKey } from '../i18n';
import { LINK_TIMEOUT_MS } from '../ring/contract';
import { useNow } from '../lib/useNow';
import { useLiveStore } from '../store/liveStore';
import { useSensorStore } from '../store/sensorStore';

/** Ring link and battery in the header, as plain text. Opens Settings. */
export function LinkChip() {
  const { t } = useI18n();
  const now = useNow();
  const { kind, status, source } = useSensorStore();
  const { latest, lastPacketAt } = useLiveStore();

  const silent = status === 'connected' && (lastPacketAt === null || now - lastPacketAt > LINK_TIMEOUT_MS);
  const [key, tone]: [MessageKey, string] = !source
    ? ['link.offline', 'bg-muted']
    : status === 'reconnecting' || status === 'connecting'
      ? [status === 'connecting' ? 'link.connecting' : 'link.reconnecting', 'bg-amber']
      : silent
        ? ['link.noData', 'bg-amber']
        : ['link.connected', 'bg-signal'];
  const low = latest !== null && latest.batteryPct <= 15;

  return (
    <a href="#/settings" className="flex min-h-11 items-center gap-2 text-[15px] whitespace-nowrap text-label hover:text-fg">
      <span aria-hidden className={`size-2 rounded-full ${tone}`} />
      <span className="max-w-[9rem] truncate">{kind === 'sim' && source && !silent ? t('link.sim') : t(key)}</span>
      {source && latest && (
        <span className={`tabular ${low ? 'text-amber' : 'text-muted'}`}>
          <span className="sr-only">{t('diag.battery')} </span>
          {latest.batteryPct}%
        </span>
      )}
    </a>
  );
}
