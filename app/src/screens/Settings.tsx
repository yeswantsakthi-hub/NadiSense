import { useAuthStore } from '../auth/authStore';
import { ConsentPanel, DataPanel, ProfilePanel } from '../components/CloudPanels';
import { LanguagePicker } from '../components/LanguagePicker';
import { Chevron } from '../components/Masthead';
import { Notice, Panel, Tag, type Tone } from '../components/Panel';
import { Segmented } from '../components/Segmented';
import { isMessageKey, LANGUAGES, useI18n, useI18nStore, type MessageKey } from '../i18n';
import { SIM_SCENARIOS } from '../ring/SimulatedRing';
import { scenarioKey, useSensorStore, type ConnectionStatus, type SourceKind } from '../store/sensorStore';

const STATUS: Record<ConnectionStatus, { key: MessageKey; tone: Tone }> = {
  connected: { key: 'link.connected', tone: 'signal' },
  connecting: { key: 'link.connecting', tone: 'label' },
  reconnecting: { key: 'link.reconnecting', tone: 'amber' },
  disconnected: { key: 'link.offline', tone: 'muted' },
};

/** Settings is a short list; each row says its current value and opens one page. */
export function Settings() {
  const { t } = useI18n();
  const status = useSensorStore((s) => s.status);
  const account = useAuthStore((s) => s.account);
  const lang = useI18nStore((s) => s.lang);
  const rows: { href: string; name: string; value?: string }[] = [
    { href: '#/ring', name: t('link.ringShort'), value: t(STATUS[status].key) },
    { href: '#/diagnostics', name: t('diag.title') },
    { href: '#/language', name: t('lang.label'), value: LANGUAGES.find((l) => l.code === lang)?.name },
    { href: '#/account', name: t('settings.account'), value: account ? account.name || account.email : t('auth.signIn') },
    { href: '#/nadi', name: t('nadiScreen.title') },
  ];
  return (
    <div>
      <ul className="divide-y divide-line border-y border-line">
        {rows.map((r) => (
          <li key={r.href}>
            <a href={r.href} className="flex min-h-16 items-center gap-3 py-2 hover:bg-panel">
              <span className="text-[18px] font-semibold">{r.name}</span>
              <span className="ml-auto min-w-0 truncate text-[16px] text-label">{r.value}</span>
              <Chevron className="size-5 shrink-0 text-muted" />
            </a>
          </li>
        ))}
      </ul>
      <Panel label={t('settings.about')} className="mt-10">
        <p className="font-semibold">{t('app.disclaimer')}</p>
        <p className="mt-1 max-w-[60ch] text-[16px] text-label">{t('settings.aboutBody')}</p>
      </Panel>
    </div>
  );
}

export function LanguagePage() {
  return <LanguagePicker />;
}

/** Which ring (or the simulator) the readings come from. */
export function RingPage() {
  const { t } = useI18n();
  const { kind, scenario, status, error, source, setKind, setScenario, connect, disconnect } = useSensorStore();
  return (
    <div className="space-y-6">
      <Tag tone={STATUS[status].tone}>{t(STATUS[status].key)}</Tag>
      <Segmented<SourceKind>
        legend={t('settings.source')}
        value={kind}
        options={[
          { value: 'ring', label: t('settings.ring') },
          { value: 'sim', label: t('settings.demo') },
        ]}
        onChange={setKind}
      />
      {kind === 'sim' && (
        <Segmented
          legend={t('settings.scenario')}
          value={scenario}
          options={SIM_SCENARIOS.map((s) => ({ value: s, label: t(scenarioKey(s)) }))}
          onChange={setScenario}
        />
      )}
      <button
        type="button"
        disabled={status === 'connecting'}
        onClick={() => (source ? disconnect() : connect())}
        className={`btn w-full sm:w-auto ${source ? 'btn-quiet' : 'btn-primary'}`}
      >
        {source ? t('settings.disconnect') : t('settings.connect')}
      </button>
      <Notice tone="error">{error && (isMessageKey(error) ? t(error) : error)}</Notice>
    </div>
  );
}

/** Optional account: sign-in, what is backed up, profile, and deleting data. */
export function AccountPage() {
  const { t } = useI18n();
  const { account, signOut } = useAuthStore();
  if (!account) {
    return (
      <div>
        <p className="text-label">{t('settings.noAccount')}</p>
        <p className="mt-1 text-label">{t('cloud.guest')}</p>
        <a href="#/signin" className="btn btn-primary mt-6 w-full sm:w-auto">
          {t('auth.signIn')}
        </a>
      </div>
    );
  }
  return (
    <div className="space-y-12">
      <div>
        <p className="label">{t('settings.signedInAs')}</p>
        <p className="text-[18px] font-semibold">{account.name || account.email}</p>
        {account.name && <p className="text-[16px] text-muted">{account.email}</p>}
        <button type="button" onClick={signOut} className="btn btn-quiet btn-small mt-4">
          {t('settings.signOut')}
        </button>
      </div>
      <ConsentPanel />
      <ProfilePanel />
      <DataPanel />
    </div>
  );
}
