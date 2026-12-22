import { Kicker, Lines } from './ui/Lines';
import { typo } from '../lib/typo';

/** Частые вопросы: раскрывающиеся строки. Работают и без JavaScript */
export function Faq({ n, items }: { n: string; items: readonly { q: string; a: string }[] }) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="sec">
      <div className="wrap grid grid-cols-12 gap-x-[var(--gutter)] gap-y-10">
        <div className="col-span-12 lg:col-span-4">
          <Kicker n={n}>Вопросы</Kicker>
          <h2 id="faq-title" className="t-h2 mt-6 lg:!text-[clamp(32px,3.6vw,68px)]">
            <Lines lines={['Частые', <span className="dim">вопросы</span>]} />
          </h2>
        </div>
        <div className="col-span-12 border-t border-ink lg:col-span-8">
          {items.map((f) => (
            <details key={f.q} className="group border-b border-line">
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-6 py-5 text-[clamp(19px,1.6vw,24px)] font-[680] leading-[1.25] tracking-[-0.02em] [&::-webkit-details-marker]:hidden">
                {/* Один элемент: иначе неразрывное слово внутри вопроса становится отдельной колонкой */}
                <span className="min-w-0">{typo(f.q)}</span>
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-current text-[20px] leading-none transition-transform duration-500 ease-[var(--ease-expo)] group-open:rotate-45 group-open:border-accent group-open:bg-accent">+</span>
              </summary>
              <p className="t-body max-w-[60ch] pb-6 text-ink-2">{typo(f.a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
