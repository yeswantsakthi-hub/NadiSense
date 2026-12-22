import { useAuthStore } from '../auth/authStore';
import { ConsentPanel, DataPanel, ProfilePanel } from '../components/CloudPanels';
import { LanguagePicker } from '../components/LanguagePicker';
import { Notice, Panel, Tag, type Tone } from '../components/Panel';
import { Segmented } from '../components/Segmented';
import { SIM_SCENARIOS } from '../ring/SimulatedRing';
import { isMessageKey, useI18n, type MessageKey } from '../i18n';
import { scenarioKey, useSensorStore, type ConnectionStatus, type SourceKind } from '../store/sensorStore';

const STATUS: Record<ConnectionStatus, { key: MessageKey; tone: Tone }> = {
  connected: { key: 'settings.connected', tone: 'signal' },
  connecting: { key: 'settings.connecting', tone: 'label' },
  reconnecting: { key: 'link.reconnecting', tone: 'amber' },
  disconnected: { key: 'settings.offline', tone: 'muted' },
};

export function Settings() {
  const { t } = useI18n();
  const { kind, scenario, status, error, source, setKind, setScenario, connect, disconnect } = useSensorStore();
  const { account, signOut } = useAuthStore();

  return (
    <div className="space-y-12">
        <Panel label={t('settings.dataSource')} aside={<Tag tone={STATUS[status].tone}>{t(STATUS[status].key)}</Tag>}>
          <div className="space-y-4">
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
            <a href="#/diagnostics" className="link flex min-h-11 items-center">
              {t('diag.title')}
            </a>
            <Notice tone="error">{error && (isMessageKey(error) ? t(error) : error)}</Notice>
          </div>
        </Panel>

        <Panel label={t('lang.label')}>
          <LanguagePicker />
        </Panel>

        <Panel label={t('settings.account')}>
          {account ? (
            <>
              <p className="label">{t('settings.signedInAs')}</p>
              <p className="text-[18px] font-semibold">{account.name || account.email}</p>
              {account.name && <p className="text-[16px] text-muted">{account.email}</p>}
            </>
          ) : (
            <p className="text-label">{t('settings.noAccount')}</p>
          )}
          <button
            type="button"
            onClick={signOut}
            className="btn btn-quiet btn-small mt-4"
          >
            {account ? t('settings.signOut') : t('auth.signIn')}
          </button>
        </Panel>



        {account ? (
          <>
            <ConsentPanel />
            <DataPanel />
          </>
        ) : (
          <Panel label={t('cloud.title')}>
            <p className="text-label">{t('cloud.guest')}</p>
          </Panel>
        )}
        {account && <ProfilePanel />}
        <Panel label={t('settings.about')}>
          <p className="font-semibold">{t('app.disclaimer')}</p>
          <p className="mt-1 max-w-[60ch] text-[16px] text-label">{t('settings.aboutBody')}</p>
        </Panel>
    </div>
  );
}
