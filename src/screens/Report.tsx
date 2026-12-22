import { useEffect, useState } from 'react';
import { useAuthStore } from '../auth/authStore';
import { createShare, listShares, revokeShare, type ShareLink } from '../cloud/api';
import { useCloudStore } from '../cloud/cloudStore';
import { Notice, Panel } from '../components/Panel';
import { useI18n } from '../i18n';
import { shareUrl } from '../lib/route';

/** Doctor links: create a read-only weekly snapshot, copy its link, revoke it. */
export function Report() {
  const { t, date } = useI18n();
  const account = useAuthStore((s) => s.account);
  const { profile, consent } = useCloudStore();
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const refresh = () => listShares().then(setLinks, () => setError(true));
  useEffect(() => {
    if (account) refresh();
  }, [account]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(false);
    try {
      await action();
      await refresh();
    } catch {
      setError(true);
    }
    setBusy(false);
  };

  const copy = async (token: string) => {
    try {
      await navigator.clipboard.writeText(shareUrl(token));
      setCopied(token);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      window.prompt(t('share.copy'), shareUrl(token));
    }
  };

  if (!account) {
    return (
      <p className="text-label">{t('cloud.guest')}</p>
    );
  }

  return (
    <div className="space-y-12">
      <section>
        <p className="max-w-[60ch] text-label">{t('share.body')}</p>
        {!consent.summaries && <p className="mt-3 text-[16px] text-amber">{t('share.needBackup')}</p>}
        <button
          type="button"
          disabled={busy || !consent.summaries}
          onClick={() => run(() => createShare(account.name || account.email, profile))}
          className="btn btn-primary mt-5 w-full sm:w-auto"
        >
          {busy ? t('auth.wait') : t('share.create')}
        </button>
        <Notice tone="error" className="mt-3">{error && t('err.generic')}</Notice>
      </section>

      <Panel label={t('share.active')} aside={links.length}>
        {links.length === 0 ? (
          <p className="max-w-[60ch] text-label">{t('share.none')}</p>
        ) : (
          <ul className="divide-y divide-line">
            {links.map((l) => (
              <li key={l.token} className="flex flex-wrap items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px]">{shareUrl(l.token)}</p>
                  <p className="text-[15px] text-muted">{t('share.expires', { date: date(l.expiresAt) })}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copy(l.token)}
                  className="btn btn-quiet btn-small"
                >
                  {copied === l.token ? t('share.copied') : t('share.copy')}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => revokeShare(l.token))}
                  className="btn btn-quiet btn-small !text-alert"
                >
                  {t('share.revoke')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
