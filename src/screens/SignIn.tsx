import { useState, type FormEvent } from 'react';
import { MIN_PASSWORD, validateSignUp } from '../auth/authErrors';
import { useAuthStore } from '../auth/authStore';
import { firebaseConfigured } from '../auth/config';
import { Field } from '../components/Field';
import { Masthead } from '../components/Masthead';
import { Notice, Panel } from '../components/Panel';
import { useI18n, type MessageKey } from '../i18n';
import { navigate } from '../lib/route';
import { useSensorStore } from '../store/sensorStore';

type Mode = 'signIn' | 'signUp' | 'reset';

export function SignIn() {
  const { t } = useI18n();
  const status = useAuthStore((s) => s.status);
  const { signIn, signUp, resetPassword, continueAsGuest } = useAuthStore();

  const [mode, setMode] = useState<Mode>('signIn');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<MessageKey | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setPassword('');
    setConfirm('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (mode === 'signUp') {
      const invalid = validateSignUp(name, password, confirm);
      if (invalid) return setError(invalid);
    }
    setBusy(true);
    const result =
      mode === 'signIn'
        ? await signIn(email, password)
        : mode === 'signUp'
          ? await signUp(name, email, password)
          : await resetPassword(email);
    setBusy(false);
    if (result) setError(result);
    else if (mode === 'reset') setNotice(t('auth.resetSent', { email: email.trim() }));
    // On sign-in / sign-up success the auth listener moves the app on.
  };

  const skip = () => {
    continueAsGuest();
    navigate(useSensorStore.getState().source ? '/dashboard' : '/connect');
  };

  const title = mode === 'signIn' ? t('auth.signIn') : mode === 'signUp' ? t('auth.createAccount') : t('auth.resetPassword');
  const submitLabel = mode === 'reset' ? t('auth.sendResetLink') : title;

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 pb-10">
      <Masthead picture={false} title={title} />
      <p className="mt-2 text-label">{t('cloud.guest')}</p>

      {!firebaseConfigured ? (
        <Panel label={t('auth.notConfiguredTitle')} className="mt-10">
          <p className="text-label">{t('auth.notConfiguredBody')}</p>
          <button type="button" onClick={skip} className="btn btn-primary mt-5 w-full">
            {t('auth.continueWithout')}
          </button>
        </Panel>
      ) : status === 'loading' ? (
        <p role="status" className="mt-10 text-label">
          {t('auth.checking')}
        </p>
      ) : (
        <>
          <section className="mt-7">
          <form onSubmit={submit} noValidate className="space-y-4">
            {mode === 'signUp' && (
              <Field label={t('auth.name')} value={name} onChange={setName} autoComplete="name" required />
            )}
            <Field
              label={t('auth.email')}
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="email"
              inputMode="email"
              required
            />
            {mode !== 'reset' && (
              <Field
                label={t('auth.password')}
                type="password"
                value={password}
                onChange={setPassword}
                autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
                hint={mode === 'signUp' ? t('auth.passwordHint') : undefined}
                minLength={mode === 'signUp' ? MIN_PASSWORD : undefined}
                required
              />
            )}
            {mode === 'signUp' && (
              <Field
                label={t('auth.confirmPassword')}
                type="password"
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
                required
              />
            )}
            <Notice tone="error">{error && t(error)}</Notice>
            <Notice>{notice}</Notice>

            <button
              type="submit"
              disabled={busy}
              className="btn btn-primary w-full"
            >
              {busy ? t('auth.wait') : submitLabel}
            </button>
          </form>
            <div className="mt-4 flex flex-col items-start">
              {mode === 'signIn' && (
                <>
                  <LinkButton onClick={() => switchMode('reset')}>{t('auth.forgot')}</LinkButton>
                  <LinkButton onClick={() => switchMode('signUp')}>{t('auth.toCreate')}</LinkButton>
                </>
              )}
              {mode === 'signUp' && <LinkButton onClick={() => switchMode('signIn')}>{t('auth.toSignIn')}</LinkButton>}
              {mode === 'reset' && <LinkButton onClick={() => switchMode('signIn')}>{t('auth.back')}</LinkButton>}
            </div>
            <p className="mt-4 text-[15px] text-muted">{t('auth.privacy')}</p>
          </section>
        </>
      )}

      <footer className="mt-auto pt-10">
        <button type="button" onClick={skip} className="btn btn-quiet w-full">
          {t('auth.useWithout')}
        </button>
        <p className="mt-3 text-[15px] text-muted">{t('auth.useWithoutHint')}</p>
      </footer>
    </div>
  );
}

function LinkButton({ onClick, children }: { onClick(): void; children: string }) {
  return (
    <button type="button" onClick={onClick} className="link min-h-11 text-[16px]">
      {children}
    </button>
  );
}
