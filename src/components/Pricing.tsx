import { plans } from '@brand/offer';
import { Kicker, Lines } from './ui/Lines';
import { Btn } from './ui/Btn';
import { emit, goTo } from '../lib/bus';
import { rub, typo } from '../lib/typo';

export function Pricing() {
  return (
    <section id="prices" aria-labelledby="prices-title" className="pb-24 md:pb-32">
      <div className="wrap">
        <div className="grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-6 pb-12 md:pb-16">
          <div className="col-span-12">
            <Kicker n="03">Цены</Kicker>
            <h2 id="prices-title" className="t-h2 mt-6">
              <Lines lines={['Три тарифа,', <span className="text-ink/35">запуск за&nbsp;неделю</span>]} inView />
            </h2>
          </div>
          <p className="t-lead col-span-12 max-w-[32ch] text-ink-2 md:col-span-4 md:col-start-9">
            {typo('Цену разработки называем до начала работ и не меняем. После запуска хостинг, боты и правки идут по подписке, её стоимость обсудим.')}
          </p>
        </div>

        <ul className="grid gap-[var(--gutter)] md:grid-cols-3">
          {plans.map((p) => (
            <li
              key={p.id}
              className={`group flex flex-col rounded-[22px] p-6 transition-transform duration-500 ease-[var(--ease-expo)] hover:-translate-y-1 sm:p-8 ${
                p.featured ? 'bg-ink text-white' : 'border border-line-strong'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="mono flex items-center gap-3">
                  <span className={`dot ${p.featured ? 'border-accent bg-accent' : 'group-hover:border-accent group-hover:bg-accent'}`} aria-hidden="true" />
                  {p.name}
                </p>
                {p.featured && <span className="tag !h-7 border-accent text-accent">Сайт + бот</span>}
              </div>
              <p className="t-sm mt-10 opacity-60">от</p>
              <p className="t-stat text-[clamp(44px,4.4vw,68px)]">{rub(p.price)}</p>
              <p className={`t-body mt-4 min-h-[3.1em] ${p.featured ? 'text-white/75' : 'text-ink-2'}`}>{typo(p.for)}</p>
              <ul className={`mt-6 border-t ${p.featured ? 'border-white/15' : 'border-line'}`}>
                {p.includes.map((x) => (
                  <li key={x} className={`t-body flex gap-3 border-b py-3 ${p.featured ? 'border-white/15' : 'border-line'}`}>
                    <span className="mt-[0.6em] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    {typo(x)}
                  </li>
                ))}
              </ul>
              <p className={`t-sm mt-5 ${p.featured ? 'text-white/55' : 'text-muted'}`}>{typo(p.note)}</p>
              <div className="mt-auto pt-8">
                <Btn
                  variant={p.featured ? 'accent' : 'dark'}
                  icon="right"
                  className="w-full"
                  onClick={() => {
                    emit('lead:interest', p.interest);
                    goTo('contact');
                  }}
                >
                  {`Обсудить «${p.name}»`}
                </Btn>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
