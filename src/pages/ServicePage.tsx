import type { ReactNode } from 'react';
import type { ServicePage as Page } from '@brand/pages/types';
import { Contact } from '../components/Contact';
import { Faq } from '../components/Faq';
import { Hero } from '../components/Hero';
import { LeadDemo } from '../components/LeadDemo';
import { Offer, Pricing } from '../components/Pricing';
import { Shell } from '../components/Shell';
import { Works } from '../components/Works';
import { BtnLink } from '../components/ui/Btn';
import { Dot, Kicker, Lines } from '../components/ui/Lines';
import { Row } from '../components/ui/Row';
import { Stripes } from '../components/ui/Stripes';
import { toLead } from '../lib/bus';
import { typo } from '../lib/typo';

type Block = { P: Page; n: string };

/** Строки-каналы: где вас ищут или что умеет услуга. Со ссылкой — ведут на соседнюю страницу */
function Channels({ P, n }: Block) {
  return (
    <section id="where" aria-labelledby="where-title" className="sec">
      <div className="wrap">
        <div className="sec-head grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-6">
          <div className="col-span-12 md:col-span-8">
            <Kicker n={n}>{P.channels.kicker}</Kicker>
            <h2 id="where-title" className="t-h2 mt-6">
              <Lines lines={[P.channels.title[0], <span className="dim">{P.channels.title[1]}</span>]} />
            </h2>
          </div>
          <p className="t-lead col-span-12 max-w-[34ch] text-ink-2 md:col-span-4">{typo(P.channels.lead)}</p>
        </div>
        <ul className="border-t border-ink">
          {P.channels.items.map((c, i) => (
            <Row key={c.title} i={i} title={c.title} line={c.line} href={c.href} />
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Что входит: шесть пунктов колонками на линиях */
function What({ P, n }: Block) {
  return (
    <section id="what" aria-labelledby="what-title" className="sec">
      <div className="wrap">
        <div className="sec-head">
          <Kicker n={n}>Что делаем</Kicker>
          <h2 id="what-title" className="t-h2 mt-6">
            <Lines lines={[P.work.title[0], <span className="dim">{P.work.title[1]}</span>]} />
          </h2>
        </div>
        <ul className="grid gap-x-[var(--gutter)] border-t border-ink md:grid-cols-2 lg:grid-cols-3">
          {P.work.items.map((w, i) => (
            <li key={w.title} className="grid grid-cols-[2.5rem_1fr] border-b border-line py-6 md:block md:py-8 md:pr-6">
              <p aria-hidden="true" className="mono pt-1.5 text-muted md:pt-0">0{i + 1}</p>
              <div className="md:mt-6">
                <h3 className="text-[clamp(21px,2vw,30px)] font-[720] leading-[1.15] tracking-[-0.025em]">{typo(w.title)}</h3>
                <p className="t-body mt-2 max-w-[38ch] text-ink-2 md:mt-3">{typo(w.line)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Как работаем: четыре шага, на чёрном. На телефоне номер слева, чтобы шаги не растягивали страницу */
function Steps({ P, n }: Block) {
  return (
    <section id="steps" data-theme="dark" aria-labelledby="steps-title" className="sec sec-pad bg-ink text-white">
      <div className="wrap">
        <div className="sec-head">
          <Kicker n={n} dark>Как работаем</Kicker>
          <h2 id="steps-title" className="t-h2 mt-6">
            <Lines lines={[P.steps.title[0], <span className="dim">{P.steps.title[1]}</span>]} />
          </h2>
        </div>
        <ol className="grid gap-x-[var(--gutter)] border-t border-white/30 sm:grid-cols-2 lg:grid-cols-4">
          {P.steps.items.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[5.5rem_1fr] items-start border-b border-white/15 py-6 sm:block sm:py-8 lg:border-b-0">
              <p className="mono col-start-2 text-white/60">{s.when}</p>
              <p aria-hidden="true" className="t-stat col-start-1 row-span-3 row-start-1 text-[clamp(52px,5vw,88px)] sm:mt-8">
                0{i + 1}
                {i === P.steps.items.length - 1 && <Dot />}
              </p>
              <h3 className="mt-2 text-[24px] font-[720] leading-[1.2] tracking-[-0.025em] sm:mt-6">{s.title}</h3>
              <p className="t-body col-start-2 mt-2 max-w-[30ch] text-white/70">{typo(s.line)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function ServicePageView({ P }: { P: Page }) {
  const interest = P.crumb;
  const works = (n: string) => <Works key="works" n={n} ids={P.works} />;
  /** Порядок секций. Номера в подписях считаются сами, поэтому секции можно переставлять */
  const blocks: ((n: string) => ReactNode)[] = [
    ...(P.worksFirst ? [works] : []),
    (n) => <Channels key="where" P={P} n={n} />,
    (n) => <What key="what" P={P} n={n} />,
    ...(P.leadDemo ? [(n: string) => <LeadDemo key="how" n={n} cta={P.cta} interest={interest} from="из Telegram" />] : []),
    (n) => [<Stripes key="stripes" />, <Steps key="steps" P={P} n={n} />],
    ...(P.worksFirst ? [] : [works]),
    (n) => (P.offer ? <Offer key="prices" n={n} o={P.offer} cta={P.cta} interest={interest} /> : <Pricing key="prices" n={n} highlight={P.plan} />),
    (n) => <Faq key="faq" n={n} items={P.faq} />,
    (n) => [<Stripes key="stripes-2" />, <Contact key="contact" n={n} />],
  ];

  return (
    <Shell kind="service" path={P.path} bar={{ label: P.cta, interest }}>
      <Hero h1Lines={P.h1Lines} lead={P.lead} facts={P.facts} crumb={P.crumb}>
        <BtnLink href="#contact" variant="dark" icon="right" onClick={toLead(interest)}>{P.cta}</BtnLink>
        {P.secondary ? (
          <BtnLink href={P.secondary.href} external={P.secondary.external} variant="line" icon={P.secondary.external ? 'out' : undefined}>{P.secondary.label}</BtnLink>
        ) : (
          <BtnLink href="#what" variant="line">Что входит</BtnLink>
        )}
      </Hero>
      {blocks.map((b, i) => b(`0${i + 1}`))}
    </Shell>
  );
}
