import { Tag } from './Panel';

interface Props {
  title: string;
  tag: string;
  /** Features this screen will hold, each with why the v1 ring can't measure it yet. */
  items: { name: string; why: string }[];
  footnote: string;
}

/** Placeholder for features the v1 ring can't measure. Shows no numbers, ever. */
export function ComingSoon({ title, tag, items, footnote }: Props) {
  return (
    <div>
      <h1 className="page-title">{title}</h1>
      <ul className="mt-8 space-y-8">
        {items.map((item) => (
          <li key={item.name}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="section-title">{item.name}</h2>
              <Tag tone="muted">{tag}</Tag>
            </div>
            <p className="mt-1.5 max-w-[60ch] text-label">{item.why}</p>
          </li>
        ))}
      </ul>
      <p className="mt-10 text-[15px] text-muted">{footnote}</p>
    </div>
  );
}
