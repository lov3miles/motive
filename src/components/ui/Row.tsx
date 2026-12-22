import { ArrowRight } from './Icons';
import { typo } from '../../lib/typo';

/**
 * Строка услуги на тонких линиях. Со ссылкой — заливается чёрным при наведении и показывает, куда ведёт.
 * onOpen — вместо перехода открыть окно (без JavaScript сработает обычная ссылка).
 * Без ссылки — просто текст: ничего не должно выглядеть нажимаемым, если нажимать нечего.
 */
export function Row({ i, title, line, href, more, onOpen }: { i: number; title: string; line: string; href?: string; more?: string; onOpen?: () => void }) {
  const grid = 'relative grid w-full grid-cols-12 items-center gap-x-[var(--gutter)] gap-y-3 py-7 text-left md:py-8';
  const body = (
    <>
      {href && <span aria-hidden="true" className="absolute inset-0 origin-bottom scale-y-0 bg-ink transition-transform duration-[600ms] ease-[var(--ease-expo)] group-hover:scale-y-100" />}
      <span aria-hidden="true" className="mono relative col-span-12 text-muted transition-colors duration-500 group-hover:text-white/60 md:col-span-1 md:pl-3">0{i + 1}</span>
      <span className="t-row relative col-span-12 transition-[color,transform] duration-500 ease-[var(--ease-expo)] group-hover:translate-x-3 group-hover:text-white md:col-span-6">
        {title}
      </span>
      <span className="relative col-span-12 max-w-[40ch] md:col-span-4 md:pr-4">
        <span className="t-body block text-ink-2 transition-colors duration-500 group-hover:text-white/80">{typo(line)}</span>
        {href && (
          <span className="label mt-4 inline-flex items-center gap-2 whitespace-nowrap text-ink transition-colors duration-500 group-hover:text-accent">
            <span className="dot border-accent bg-accent" aria-hidden="true" />
            {more ?? 'Подробнее'}
            <ArrowRight className="ico !h-4 !w-4 transition-transform duration-500 group-hover:translate-x-1" />
          </span>
        )}
      </span>
      {href && (
        <span aria-hidden="true" className="relative col-span-1 hidden justify-self-end pr-3 md:block">
          <span className="grid h-12 w-12 place-items-center rounded-full border border-ink bg-ink text-white transition-all duration-500 group-hover:-rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-ink">
            <ArrowRight />
          </span>
        </span>
      )}
    </>
  );
  return (
    <li className="border-b border-ink">
      {href ? <a href={href} onClick={onOpen && ((e) => (e.preventDefault(), onOpen()))} className={`group overflow-hidden ${grid}`}>{body}</a> : <div className={grid}>{body}</div>}
    </li>
  );
}
