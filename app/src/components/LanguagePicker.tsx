import { LANGUAGES, useI18n, useI18nStore, type Lang } from '../i18n';
import { Segmented } from './Segmented';

/** The eight languages, each written in its own script. */
export function LanguagePicker() {
  const { t } = useI18n();
  const lang = useI18nStore((s) => s.lang);
  const setLang = useI18nStore((s) => s.setLang);
  return (
    <Segmented<Lang>
      legend={t('lang.label')}
      hideLegend
      value={lang}
      options={LANGUAGES.map((l) => ({ value: l.code, label: l.name, lang: l.code, title: l.english }))}
      onChange={setLang}
    />
  );
}

/** Compact version for the top of sign-in, pairing and shared pages: the phone's own list. */
export function LanguageSelect() {
  const { t } = useI18n();
  const lang = useI18nStore((s) => s.lang);
  const setLang = useI18nStore((s) => s.setLang);
  return (
    <select
      aria-label={t('lang.label')}
      value={lang}
      onChange={(e) => setLang(e.target.value as Lang)}
      className="h-11 cursor-pointer rounded-[10px] bg-panel-2 px-4 text-[15px] font-medium text-fg hover:bg-panel-3"
    >
      {LANGUAGES.map((l) => (
        <option key={l.code} value={l.code} lang={l.code}>
          {l.name}
        </option>
      ))}
    </select>
  );
}
