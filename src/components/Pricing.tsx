import { plans } from '@brand/offer';
import { Kicker, Lines } from './ui/Lines';
import { Btn } from './ui/Btn';
import { emit, goToLead } from '../lib/bus';
import { rub, typo } from '../lib/typo';

/**
 * Три тарифа колонками, без карточек: только тонкие линии, как в референсе.
 * Средний выделен чёрной полосой сверху и оранжевой кнопкой.
 */
export function Pricing({ n = '03' }: { n?: string } = {}) {
  return (
    <section id="prices" aria-labelledby="prices-title" className="pb-24 md:pb-32">
      <div className="wrap">
        <div className="grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-6 pb-12 md:pb-16">
          <div className="col-span-12 md:col-span-8">
            <Kicker n={n}>Цены</Kicker>
            <h2 id="prices-title" className="t-h2 mt-6">
              <Lines lines={['Три тарифа,', <span className="dim">запуск за&nbsp;неделю</span>]} inView />
            </h2>
          </div>
          <p className="t-lead col-span-12 max-w-[34ch] text-ink-2 md:col-span-4">
            {typo('Цену разработки называем до начала работ и не меняем. После запуска хостинг, боты и правки идут по подписке, её стоимость обсудим.')}
          </p>
        </div>

        <ul className="grid border-t border-ink lg:grid-cols-3">
          {plans.map((p, i) => (
            <li
              key={p.id}
              aria-labelledby={`plan-${p.id}`}
              className={`relative flex flex-col pb-10 pt-8 lg:px-[var(--gutter)] lg:pb-4 lg:first:pl-0 lg:last:pr-0 ${
                i ? 'border-t border-line lg:border-l lg:border-t-0' : ''
              }`}
            >
              {p.featured && <span aria-hidden="true" className="absolute inset-x-0 -top-px h-[6px] bg-ink lg:inset-x-[var(--gutter)]" />}
              <div className="flex items-center justify-between gap-3">
                <h3 id={`plan-${p.id}`} className="mono flex items-center gap-3 text-ink">
                  <span className={`dot ${p.featured ? 'border-accent bg-accent' : ''}`} aria-hidden="true" />
                  {p.name}
                </h3>
                {p.featured && <span className="mono text-muted">Сайт + бот</span>}
              </div>

              <p className="mt-10 lg:mt-14">
                <span className="t-sm block text-muted">от</span>
                <span className="t-stat block text-[clamp(48px,4.6vw,76px)]">{rub(p.price)}</span>
              </p>
              <p className="t-body mt-4 max-w-[30ch] text-ink-2 lg:min-h-[3.1em]">{typo(p.for)}</p>

              <ul className="mt-8 border-t border-line">
                {p.includes.map((x) => (
                  <li key={x} className="t-body flex gap-3 border-b border-line py-3">
                    <span className="mt-[0.6em] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-ink" aria-hidden="true" />
                    {typo(x)}
                  </li>
                ))}
              </ul>
              <p className="t-sm mt-5 text-muted">{typo(p.note)}</p>

              <div className="mt-auto pt-8 md:max-w-[420px] lg:max-w-none">
                <Btn
                  variant={p.featured ? 'accent' : 'line'}
                  icon="right"
                  className="w-full"
                  onClick={() => {
                    emit('lead:interest', { interest: p.interest, label: `тариф «${p.name}»` });
                    goToLead();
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
