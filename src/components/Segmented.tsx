import { useId } from 'react';

interface Props<T extends string> {
  legend: string;
  /** Keep the legend for screen readers only (when a title already says it). */
  hideLegend?: boolean;
  value: T;
  options: { value: T; label: string; lang?: string; title?: string }[];
  onChange(value: T): void;
}

/** Pick one of a few options. Real radios, so arrow keys work; the choice is inverted, chalk on black. */
export function Segmented<T extends string>({ legend, hideLegend, value, options, onChange }: Props<T>) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className={hideLegend ? 'sr-only' : 'label mb-2'}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <label
              key={o.value}
              lang={o.lang}
              title={o.title}
              className={`flex min-h-11 cursor-pointer items-center rounded-full px-4 text-[15px] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-select ${
                selected ? 'bg-fg text-black' : 'bg-panel-2 text-label hover:bg-panel-3 hover:text-fg'
              }`}
            >
              <input type="radio" name={name} value={o.value} checked={selected} onChange={() => onChange(o.value)} className="sr-only" />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
