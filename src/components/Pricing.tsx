import type { ReactNode } from 'react';
import { cardsPrice, minPrice, plans, rubText as rub, subscription, type PlanId } from '@brand/offer';
import type { ServicePage } from '@brand/pages/types';
import { Kicker, Lines } from './ui/Lines';
import { BtnLink } from './ui/Btn';
import { ArrowRight } from './ui/Icons';
import { toLead } from '../lib/bus';
import { typo } from '../lib/typo';

/** Общая рамка секции с ценами: заголовок слева, условие справа */
function Frame({ n, kicker, title, lead, children }: { n: string; kicker: string; title: readonly [string, string]; lead: string; children: ReactNode }) {
  return (
    <section id="prices" aria-labelledby="prices-title" className="sec">
      <div className="wrap">
        <div className="sec-head grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-6">
          <div className="col-span-12 md:col-span-8">
            <Kicker n={n}>{kicker}</Kicker>
            <h2 id="prices-title" className="t-h2 mt-6">
              <Lines lines={[title[0], <span className="dim">{title[1]}</span>]} />
            </h2>
          </div>
          <p className="t-lead col-span-12 max-w-[34ch] text-ink-2 md:col-span-4">{typo(lead)}</p>
        </div>
        {children}
      </div>
    </section>
  );
}

/** Что входит: строки на тонких линиях */
function Includes({ items }: { items: readonly string[] }) {
  return (
    <ul className="border-t border-line">
      {items.map((x) => (
        <li key={x} className="t-body flex gap-3 border-b border-line py-3">
          <span className="mt-[0.6em] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-ink" aria-hidden="true" />
          {typo(x)}
        </li>
      ))}
    </ul>
  );
}

const side = 'ulink t-sm inline-flex min-h-[44px] items-center gap-2 text-ink-2 hover:text-ink';

/**
 * Три тарифа колонками, без карточек: только тонкие линии, как в референсе.
 * Один выделен чёрной полосой сверху и оранжевой кнопкой: обычно «Запись», на странице ботов «Под ключ».
 */
export function Pricing({ n, highlight = 'zapis' }: { n: string; highlight?: PlanId }) {
  return (
    <Frame
      n={n}
      kicker="Цены"
      title={['Три тарифа,', 'запуск за\u00a0неделю']}
      lead={`Цену разработки называем до начала работ и не меняем. После запуска хостинг, боты и правки по подписке ${subscription}.`}
    >
      <ul className="grid border-t border-ink lg:grid-cols-3">
        {plans.map((p, i) => (
          <li
            key={p.id}
            aria-labelledby={`plan-${p.id}`}
            className={`relative grid content-start gap-x-[var(--gutter)] pb-10 pt-8 md:grid-cols-2 lg:flex lg:flex-col lg:px-[var(--gutter)] lg:pb-4 lg:first:pl-0 lg:last:pr-0 ${i ? 'border-t border-line lg:border-l lg:border-t-0' : ''}`}
          >
            {p.id === highlight && <span aria-hidden="true" className={`absolute inset-x-0 -top-px h-[6px] bg-ink ${i ? 'lg:left-[var(--gutter)]' : ''} ${i < plans.length - 1 ? 'lg:right-[var(--gutter)]' : ''}`} />}
            <div>
              <div className="flex items-center justify-between gap-3">
                <h3 id={`plan-${p.id}`} className="mono flex items-center gap-3 text-ink">
                  <span className={`dot ${p.id === highlight ? 'border-accent bg-accent' : ''}`} aria-hidden="true" />
                  {p.name}
                </h3>
                {p.id === highlight && <span className="mono text-muted">{highlight === 'zapis' ? 'Сайт + бот' : 'Сайт + два бота'}</span>}
              </div>
              <p className="mt-8 lg:mt-14">
                <span className="t-sm block text-muted">от</span>
                <span className="t-stat block text-[clamp(48px,4.6vw,76px)]">{rub(p.price)}</span>
              </p>
              <p className="t-body mt-4 max-w-[30ch] text-ink-2 lg:min-h-[3.1em]">{typo(p.for)}</p>
            </div>
            <div className="mt-8 md:mt-0 lg:mt-8 lg:flex lg:flex-1 lg:flex-col">
              <Includes items={p.includes} />
              <p className="t-sm mt-5 text-muted">{typo(p.note)}</p>
              <div className="mt-auto pt-8">
                <BtnLink href="#contact" variant={p.id === highlight ? 'accent' : 'line'} icon="right" className="w-full" onClick={toLead(`тариф «${p.name}»`)}>
                  {`Обсудить «${p.acc}»`}
                </BtnLink>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="border-t border-line pt-4 lg:mt-10">
        <a href="/karty/" className={side}>
          <span>{typo(`Только карточки в Яндекс Картах и 2ГИС: от ${rub(cardsPrice)} за обе`)}</span>
          <ArrowRight className="ico !h-4 !w-4" />
        </a>
      </p>
    </Frame>
  );
}

/** Своя цена страницы: одна колонка с тем же видом, что у тарифов, и ссылка на тарифы сайта */
export function Offer({ n, o, cta, interest }: { n: string; o: NonNullable<ServicePage['offer']>; cta: string; interest: string }) {
  return (
    <Frame n={n} kicker="Цена" title={['Одна цена', 'за\u00a0обе карточки']} lead="Цену называем до начала работ и не меняем.">
      <div className="relative grid grid-cols-12 gap-x-[var(--gutter)] gap-y-8 border-t border-ink pt-8">
        <span aria-hidden="true" className="absolute inset-x-0 -top-px h-[6px] bg-ink" />
        <div className="col-span-12 lg:col-span-4">
          <h3 className="mono flex items-center gap-3 text-ink">
            <span className="dot border-accent bg-accent" aria-hidden="true" />
            {o.name}
          </h3>
          <p className="mt-10">
            <span className="t-sm block text-muted">от</span>
            <span className="t-stat block text-[clamp(56px,5.6vw,96px)]">{rub(o.price)}</span>
          </p>
          <p className="t-body mt-4 max-w-[32ch] text-ink-2">{typo(o.for)}</p>
        </div>
        <div className="col-span-12 md:col-span-7 lg:col-span-5">
          <Includes items={o.includes} />
          <p className="t-sm mt-5 text-muted">{typo(o.note)}</p>
        </div>
        <div className="col-span-12 flex flex-col gap-4 md:col-span-5 lg:col-span-3 lg:justify-end">
          <BtnLink href="#contact" variant="accent" icon="right" className="w-full" onClick={toLead(interest)}>{cta}</BtnLink>
          <a href="/#prices" className={`${side} self-start`}>
            <span>Нужен ещё сайт? Тарифы от&nbsp;{rub(minPrice)}</span>
            <ArrowRight className="ico !h-4 !w-4" />
          </a>
        </div>
      </div>
    </Frame>
  );
}
