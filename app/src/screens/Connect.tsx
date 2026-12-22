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

/** Welcome and pairing in one screen: connect the ring or try the demo. No account needed. */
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
    // Starting without signing in is a choice to use the app on this phone only.
    const auth = useAuthStore.getState();
    if (auth.status !== 'signedIn') auth.continueAsGuest();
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
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col overflow-x-clip px-5 pb-10">
      <Masthead searching={connecting && kind === 'ring'} title={connecting && kind === 'ring' ? t('pair.searching') : t('app.tagline')} />

      {error && (
        <div role="alert" className="mt-5">
          <p className="text-[17px] font-semibold text-alert">{errorKey ? t(errorKey) : error}</p>
          {fix && <p className="mt-1 text-[16px] text-label">{t(fix)}</p>}
        </div>
      )}

      {!showDemo ? (
        <div className="mt-6 space-y-3">
          <button type="button" disabled={connecting || !bluetooth} onClick={() => start('ring')} className="btn btn-primary w-full">
            {connecting && kind === 'ring' ? t('pair.searching') : error ? t('pair.retry') : t('connect.pair')}
          </button>
          {!bluetooth && <p className="text-center text-[15px] text-amber">{t('connect.noBluetooth')}</p>}
          <button type="button" onClick={() => setShowDemo(true)} className="btn btn-quiet w-full">
            {t('pair.tryDemo')}
          </button>
        </div>
      ) : (
        <section className="mt-6">
          <p className="mb-4 text-[16px] text-label">{t('pair.demoHint')}</p>
          <Segmented
            legend={t('connect.scenario')}
            value={scenario}
            options={SIM_SCENARIOS.map((s) => ({ value: s, label: t(scenarioKey(s)) }))}
            onChange={setScenario}
          />
          <button type="button" disabled={connecting} onClick={() => start('sim')} className="btn btn-primary mt-5 w-full">
            {connecting && kind === 'sim' ? t('connect.starting') : t('connect.useDemo')}
          </button>
          <button type="button" onClick={() => setShowDemo(false)} className="btn btn-quiet mt-3 w-full">
            {t('connect.pair')}
          </button>
        </section>
      )}

      {askConsent && (
        <div className="mt-10">
          <ConsentPanel firstTime />
        </div>
      )}

      {!showDemo && (
        <section className="mt-10">
          <h2 className="section-title">{t('pair.title')}</h2>
          <ol className="mt-4 space-y-4">
            {steps.map(({ title, hint }, i) => (
              <li key={title} className="flex gap-4">
                <span className="num w-7 shrink-0 pt-2 text-[34px]">{i + 1}</span>
                <span className="min-w-0">
                  <span className="block text-[17px] font-semibold">{t(title)}</span>
                  <span className="block text-[16px] text-label">{t(hint)}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <footer className="mt-auto pt-10 text-[15px] text-muted">
        {account ? (
          <button type="button" onClick={signOut} className="link min-h-11">
            {t('settings.signOut')}
          </button>
        ) : (
          <a href="#/signin" className="link inline-flex min-h-11 items-center">
            {t('auth.signIn')}
          </a>
        )}
        <p className="mt-2">{t('app.disclaimer')}</p>
      </footer>
    </div>
  );
}
