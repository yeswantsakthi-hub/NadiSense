import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useAuthStore } from './auth/authStore';
import { ChartIcon, CheckListIcon, GearIcon, HeartIcon } from './components/icons';
import { LinkChip } from './components/LinkChip';
import { Wordmark } from './components/Logo';
import { BackLink } from './components/Masthead';
import { SessionMonitor } from './components/SessionMonitor';
import { useDocumentLang, useI18n, type MessageKey } from './i18n';

import { readShareToken, type Route } from './lib/route';

import { Connect } from './screens/Connect';
import { Dashboard } from './screens/Dashboard';
import { Details } from './screens/Details';
import { Diagnostics } from './screens/Diagnostics';
import { EcgCheck } from './screens/EcgCheck';
import { History } from './screens/History';
import { NadiInsights } from './screens/NadiInsights';
import { Report } from './screens/Report';
import { AccountPage, LanguagePage, RingPage, Settings } from './screens/Settings';
import { ShareView } from './screens/ShareView';
import { SignIn } from './screens/SignIn';
import { Validation } from './screens/Validation';
import { useSensorStore } from './store/sensorStore';

// Chart-heavy screens load on demand so the live screens open fast.
const Accuracy = lazy(() => import('./screens/Accuracy').then((m) => ({ default: m.Accuracy })));

const SCREENS: Record<Route, () => ReactNode> = {
  '/signin': () => <SignIn />,
  '/connect': () => <Connect />,
  '/dashboard': () => <Dashboard />,
  '/details': () => <Details />,
  '/validate': () => <Validation />,
  '/accuracy': () => (
    <Suspense fallback={null}>
      <Accuracy />
    </Suspense>
  ),
  '/ecg': () => <EcgCheck />,
  '/nadi': () => <NadiInsights />,
  '/history': () => <History />,
  '/report': () => <Report />,
  '/settings': () => <Settings />,
  '/ring': () => <RingPage />,
  '/language': () => <LanguagePage />,
  '/account': () => <AccountPage />,
  '/diagnostics': () => <Diagnostics />,
};

const NAV: { route: Route; label: MessageKey }[] = [
  { route: '/dashboard', label: 'nav.pulse' },
  { route: '/history', label: 'nav.history' },
  { route: '/validate', label: 'nav.validate' },
  { route: '/settings', label: 'nav.settings' },
];

/** Screens that need a live connection; without one we send people to Connect. */
const NEEDS_SOURCE: Route[] = ['/dashboard', '/details'];
/** Full-screen pages without the header and tab bar. */
const BARE: Route[] = ['/signin', '/connect'];

function readRoute(): Route | null {
  const path = window.location.hash.slice(1);
  return path in SCREENS ? (path as Route) : null;
}

/** Hash routing keeps the app a static bundle that works offline and from any path. */
function useRoute(): Route {
  const authStatus = useAuthStore((s) => s.status);
  // A ring that is reconnecting still counts: keep the person on their screen.
  const connected = useSensorStore((s) => s.source !== null);
  const [route, setRoute] = useState<Route | null>(readRoute);

  useEffect(() => {
    const onChange = () => setRoute(readRoute());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const home: Route = connected ? '/dashboard' : '/connect';
  // Signing in is optional: people start on the welcome screen and can open sign-in from there.
  if (authStatus !== 'signedIn' && authStatus !== 'guest') return route === '/signin' ? '/signin' : '/connect';
  if (!route || (route === '/signin' && authStatus === 'signedIn')) return home;
  if (!connected && NEEDS_SOURCE.includes(route)) return '/connect';
  return route;
}

/** Pages that sit under a tab: they keep it lit and get a link back to it. */
const PARENT: Partial<Record<Route, { route: Route; label: MessageKey }>> = {
  '/details': { route: '/dashboard', label: 'nav.pulse' },
  '/report': { route: '/history', label: 'nav.history' },
  '/accuracy': { route: '/validate', label: 'val.title' },
  '/ring': { route: '/settings', label: 'nav.settings' },
  '/diagnostics': { route: '/settings', label: 'nav.settings' },
  '/language': { route: '/settings', label: 'nav.settings' },
  '/account': { route: '/settings', label: 'nav.settings' },
  '/nadi': { route: '/settings', label: 'nav.settings' },
  '/ecg': { route: '/settings', label: 'nav.settings' },
};

function isActive(navRoute: Route, route: Route): boolean {
  return navRoute === (PARENT[route]?.route ?? route);
}

/** Doctor links (#/share/<token>) are public pages outside the sign-in gate. */
function useShareToken(): string | null {
  const [token, setToken] = useState(readShareToken);
  useEffect(() => {
    const onChange = () => setToken(readShareToken());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return token;
}

export default function App() {
  const shareToken = useShareToken();
  useDocumentLang();
  return shareToken ? <ShareView token={shareToken} /> : <MainApp />;
}

function MainApp() {
  const route = useRoute();

  useEffect(() => {
    if (window.location.hash.slice(1) !== route) window.history.replaceState(null, '', `#${route}`);
    window.scrollTo(0, 0);
  }, [route]);

  return (
    <>
      <SessionMonitor />
      {BARE.includes(route) ? (
        <div key={route} className="screen-in">
          {SCREENS[route]()}
        </div>
      ) : (
        <div className="flex min-h-dvh flex-col">
          <AppHeader route={route} />
          {/* The live screen uses the full width; other screens sit in a readable column. */}
          <main key={route} className="screen-in mx-auto w-full max-w-[1120px] flex-1 px-5 pt-5 pb-32 lg:px-8 lg:pt-8 lg:pb-16">
            {route === '/dashboard' ? (
              SCREENS[route]()
            ) : (
              <div className="max-w-2xl">
                <PageTitle route={route} />
                {SCREENS[route]()}
              </div>
            )}
          </main>
          <TabBar route={route} />
        </div>
      )}
    </>
  );
}

/** Large page title for screens that don't draw their own. */
const TITLES: Partial<Record<Route, MessageKey>> = {
  '/history': 'nav.history',
  '/settings': 'nav.settings',
  '/details': 'nav.details',
  '/ring': 'link.ringShort',
  '/language': 'lang.label',
  '/account': 'settings.account',
  '/accuracy': 'acc.title',
  '/diagnostics': 'diag.title',
  '/report': 'report.title',
};

function PageTitle({ route }: { route: Route }) {
  const { t } = useI18n();
  const key = TITLES[route];
  const parent = PARENT[route];
  return (
    <>
      {parent && <BackLink href={`#${parent.route}`}>{t(parent.label)}</BackLink>}
      {key && <h1 className="page-title mb-6">{t(key)}</h1>}
    </>
  );
}

function AppHeader({ route }: { route: Route }) {
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-30 bg-bg">
      <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-10 px-5 lg:px-8">
        <a href="#/dashboard" aria-label="NadiSense" className="shrink-0">
          <Wordmark />
        </a>
        <nav aria-label={t('nav.main')} className="hidden lg:block">
          <ul className="flex gap-7">
            {NAV.map(({ route: r, label }) => {
              const active = isActive(r, route);
              return (
                <li key={r}>
                  <a
                    href={`#${r}`}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-11 items-center text-[17px] ${active ? 'font-semibold text-fg' : 'text-muted hover:text-fg'}`}
                  >
                    {t(label)}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <LinkChip />
        </div>
      </div>
    </header>
  );
}

const TAB_ICON: Record<string, (p: { className?: string }) => ReactNode> = {
  '/dashboard': HeartIcon,
  '/validate': CheckListIcon,
  '/history': ChartIcon,
  '/settings': GearIcon,
};

/** Phone navigation: standard bottom bar, active tab in ink with a red icon. */
function TabBar({ route }: { route: Route }) {
  const { t } = useI18n();
  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex max-w-xl">
        {NAV.map(({ route: r, label }) => {
          const active = isActive(r, route);
          const Icon = TAB_ICON[r]!;
          return (
            <li key={r} className="min-w-0 flex-1">
              <a
                href={`#${r}`}
                aria-current={active ? 'page' : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 px-0.5 tight-label text-center text-[13px] leading-tight font-medium [overflow-wrap:anywhere] ${
                  active ? 'text-fg' : 'text-muted hover:text-label'
                }`}
              >
                <Icon className={`size-6 ${active ? 'text-brand' : ''}`} />
                {t(label)}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
