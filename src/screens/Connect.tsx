import { useEffect, useState } from 'react';
import { useAuthStore } from '../auth/authStore';
import { useCloudStore } from '../cloud/cloudStore';
import { ConsentPanel } from '../components/CloudPanels';
import { Masthead } from '../components/Masthead';
import { Segmented } from '../components/Segmented';
import { isMessageKey, useI18n, type MessageKey } from '../i18n';
import { navigate } from '../lib/route';
import { SIM_SCENARIOS } from '../ring/SimulatedRing';
import { browserBluetooth } from '../ring/webBluetooth';
import { scenarioKey, useSensorStore, type SourceKind } from '../store/sensorStore';

/** How to fix each pairing problem, shown under the error. */
const FIX: Partial<Record<MessageKey, MessageKey>> = {
  'err.ringNotFound': 'pair.fixNotFound',
  'err.blePermission': 'pair.fixPermission',
  'err.bluetoothOff': 'pair.fixBluetooth',
  'err.ringConnect': 'pair.fixConnect',
  'err.bleUnavailable': 'pair.fixBrowser',
};

/** Guided pairing: three checks, one big button, friendly errors, and a demo option. */
export function Connect() {
  const { t } = useI18n();
  const { status, error, kind, scenario, connect, setScenario } = useSensorStore();
  const account = useAuthStore((s) => s.account);
  const signOut = useAuthStore((s) => s.signOut);
  // Ask once, right after the first sign-in, what may be stored in the cloud.
  const askConsent = useCloudStore((s) => s.loaded && s.consent.decidedAt === null) && account !== null;
  const connecting = status === 'connecting';
  const bluetooth = browserBluetooth() !== undefined;
  const [showDemo, setShowDemo] = useState(false);

  const start = async (k: SourceKind) => {
    if (await connect(k)) navigate('/dashboard');
  };

  // A ring paired earlier can often reconnect without the chooser.
  useEffect(() => {
    useSensorStore
      .getState()
      .restore()
      .then((ok) => ok && navigate('/dashboard'));
  }, []);

  const steps: { title: MessageKey; hint: MessageKey }[] = [
    { title: 'pair.step1', hint: 'pair.step1Hint' },
    { title: 'pair.step2', hint: 'pair.step2Hint' },
    { title: 'pair.step3', hint: 'pair.step3Hint' },
  ];
  const errorKey = error && isMessageKey(error) ? error : null;
  const fix = errorKey ? FIX[errorKey] : undefined;

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 pb-10">
      <Masthead
        active={connecting}
        title={connecting && kind === 'ring' ? t('pair.searching') : t('pair.title')}
        subtitle={t('pair.subtitle')}
      />

      <ol className="mt-7 space-y-5">
        {steps.map(({ title, hint }, i) => (
          <li key={title} className="flex gap-4">
            <span className="num w-7 shrink-0 pt-1.5 text-[34px] text-fg">{i + 1}</span>
            <span className="min-w-0">
              <span className="block text-[18px] font-semibold">{t(title)}</span>
              <span className="block text-[16px] text-label">{t(hint)}</span>
            </span>
          </li>
        ))}
      </ol>

      {askConsent && (
        <div className="mt-10">
          <ConsentPanel firstTime />
        </div>
      )}

      {error && (
        <div role="alert" className="mt-7">
          <p className="text-[17px] font-semibold text-alert">{errorKey ? t(errorKey) : error}</p>
          {fix && <p className="mt-1 text-[16px] text-label">{t(fix)}</p>}
        </div>
      )}

      <button type="button" disabled={connecting || !bluetooth} onClick={() => start('ring')} className="btn btn-primary mt-8 w-full">
        {connecting && kind === 'ring' ? t('pair.searching') : error ? t('pair.retry') : t('connect.pair')}
      </button>
      {!bluetooth && <p className="mt-2 text-center text-[15px] text-amber">{t('connect.noBluetooth')}</p>}

      {!showDemo ? (
        <button type="button" onClick={() => setShowDemo(true)} className="btn btn-quiet mt-3 w-full">
          {t('pair.tryDemo')}
        </button>
      ) : (
        <section className="mt-10">
          <h2 className="section-title">{t('connect.demo')}</h2>
          <p className="mt-1 mb-4 text-[16px] text-label">{t('pair.demoHint')}</p>
          <Segmented
            legend={t('connect.scenario')}
            hideLegend
            value={scenario}
            options={SIM_SCENARIOS.map((s) => ({ value: s, label: t(scenarioKey(s)) }))}
            onChange={setScenario}
          />
          <button type="button" disabled={connecting} onClick={() => start('sim')} className="btn btn-quiet mt-5 w-full">
            {connecting && kind === 'sim' ? t('connect.starting') : t('connect.useDemo')}
          </button>
        </section>
      )}

      <div className="mt-auto pt-10 text-[15px] text-muted">
        <button type="button" onClick={signOut} className="link min-h-11">
          {account ? t('settings.signOut') : t('auth.signIn')}
        </button>
        <p className="mt-2">{t('app.disclaimer')}</p>
      </div>
    </div>
  );
}
