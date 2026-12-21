import { services } from '@brand/offer';
import { Kicker, Lines } from './ui/Lines';
import { ArrowRight } from './ui/Icons';
import { emit, goToLead } from '../lib/bus';
import { typo } from '../lib/typo';

/** Строки-услуги. При наведении строка заливается чёрным снизу вверх, клик ведёт в заявку с выбранной услугой. */
export function Services() {
  return (
    <section id="services" aria-labelledby="services-title" className="py-24 md:py-32">
      <div className="wrap">
        <div className="grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-6 pb-12 md:pb-16">
          <div className="col-span-12">
            <Kicker n="02">Что делаем</Kicker>
            <h2 id="services-title" className="t-h2 mt-6">
              <Lines lines={['Сайт, запись', <span className="dim">и&nbsp;продвижение</span>]} inView />
            </h2>
          </div>
        </div>

        <ul className="border-t border-ink">
          {services.map((s, i) => (
            <li key={s.id} className="border-b border-ink">
              {'href' in s ? (
                <a href={s.href} className="group relative grid w-full grid-cols-12 items-center gap-x-[var(--gutter)] gap-y-3 overflow-hidden py-7 text-left md:py-9">
                <span aria-hidden="true" className="absolute inset-0 -z-0 origin-bottom scale-y-0 bg-ink transition-transform duration-[600ms] ease-[var(--ease-expo)] group-hover:scale-y-100" />
                <span className="mono relative col-span-12 text-muted transition-colors duration-500 group-hover:text-white/60 md:col-span-1 md:pl-3">0{i + 1}</span>
                <span className="t-h3 relative col-span-12 whitespace-nowrap !text-[calc((100vw-2*var(--gutter))/9.4)] transition-[color,transform] duration-500 ease-[var(--ease-expo)] group-hover:translate-x-3 group-hover:text-white md:col-span-6 md:!text-[min(4.3vw,78px)]">
                  {s.title}
                </span>
                <span className="t-body relative col-span-12 max-w-[38ch] text-ink-2 transition-colors duration-500 group-hover:text-white/80 md:col-span-4">
                  {typo(s.line)}
                </span>
                <span className="relative col-span-1 hidden justify-self-end pr-3 md:block">
                  <span className="grid h-12 w-12 place-items-center rounded-full border border-current transition-all duration-500 group-hover:-rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-ink">
                    <ArrowRight />
                  </span>
                </span>
              </a>
              ) : (
              <button
                type="button"
                onClick={() => {
                  emit('lead:interest', { interest: s.interest, label: s.title.toLowerCase() });
                  goToLead();
                }}
                className="group relative grid w-full grid-cols-12 items-center gap-x-[var(--gutter)] gap-y-3 overflow-hidden py-7 text-left md:py-9"
              >
                <span aria-hidden="true" className="absolute inset-0 -z-0 origin-bottom scale-y-0 bg-ink transition-transform duration-[600ms] ease-[var(--ease-expo)] group-hover:scale-y-100" />
                <span className="mono relative col-span-12 text-muted transition-colors duration-500 group-hover:text-white/60 md:col-span-1 md:pl-3">0{i + 1}</span>
                <span className="t-h3 relative col-span-12 whitespace-nowrap !text-[calc((100vw-2*var(--gutter))/9.4)] transition-[color,transform] duration-500 ease-[var(--ease-expo)] group-hover:translate-x-3 group-hover:text-white md:col-span-6 md:!text-[min(4.3vw,78px)]">
                  {s.title}
                </span>
                <span className="t-body relative col-span-12 max-w-[38ch] text-ink-2 transition-colors duration-500 group-hover:text-white/80 md:col-span-4">
                  {typo(s.line)}
                </span>
                <span className="relative col-span-1 hidden justify-self-end pr-3 md:block">
                  <span className="grid h-12 w-12 place-items-center rounded-full border border-current transition-all duration-500 group-hover:-rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-ink">
                    <ArrowRight />
                  </span>
                </span>
              </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
