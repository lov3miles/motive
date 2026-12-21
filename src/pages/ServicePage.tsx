import { useRef } from 'react';
import { m, useReducedMotion } from 'motion/react';
import type { ServicePage as Page } from '@brand/pages';
import { minPrice } from '@brand/offer';
import { Header } from '../components/Header';
import { Works } from '../components/Works';
import { Pricing } from '../components/Pricing';
import { Contact, Footer } from '../components/Contact';
import { MobileBar } from '../components/MobileBar';
import { Stripes } from '../components/ui/Stripes';
import { Kicker, Lines } from '../components/ui/Lines';
import { Btn, BtnLink } from '../components/ui/Btn';
import { ArrowRight } from '../components/ui/Icons';
import { Wheel } from '../components/hero/Wheel';
import { HeroFx } from '../components/hero/HeroFx';
import { emit, goToLead } from '../lib/bus';
import { rub, typo } from '../lib/typo';

const EASE = [0.16, 1, 0.3, 1] as const;
const withDot = (lines: readonly string[]) => lines.map((l, i) => (i === lines.length - 1 ? <>{l}<Dot /></> : l));
const Dot = () => <span className="ml-[0.06em] inline-block h-[0.16em] w-[0.16em] rounded-full bg-accent align-baseline" aria-hidden="true" />;
const toLead = (P: Page) => {
  emit('lead:interest', { interest: 'Продвижение', label: P.crumb.toLowerCase() });
  goToLead();
};

function Hero({ P }: { P: Page }) {
  const reduce = useReducedMotion();
  const host = useRef<HTMLElement>(null);
  const fade = (d: number) => ({
    initial: reduce ? false : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, ease: EASE, delay: d },
  });
  return (
    <section ref={host} id="top" aria-labelledby="hero-title" className="relative flex min-h-[100svh] flex-col overflow-hidden pt-[var(--header-h)]">
      <HeroFx host={host} className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute bottom-[1.5%] right-[-44vw] aspect-square w-[104vw] wheel-ghost md:right-[-26vw] md:w-[72vw] md:landscape:bottom-auto md:landscape:right-[-12vw] md:landscape:top-[46%] md:landscape:-translate-y-1/2 md:landscape:w-[min(60vw,104vh)]">
        <m.div className="h-full w-full" initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 2.2, ease: EASE, delay: 0.2 }}>
          <Wheel className="h-full w-full" />
        </m.div>
      </div>

      <div className="wrap relative z-10 flex flex-1 flex-col justify-center gap-10 pb-12 md:py-16">
        <nav aria-label="Вы здесь" className="mono flex items-center gap-2 text-muted" data-fx-guard>
          <a href="/" className="ulink inline-flex min-h-[44px] items-center hover:text-ink">MOTIVE</a>
          <span aria-hidden="true">/</span>
          <span className="text-ink" aria-current="page">{P.crumb}</span>
        </nav>
        <h1 id="hero-title" data-fx-guard className="t-hero -mt-4 text-[calc((100vw-2*var(--gutter))/8.6)] md:max-w-[62%] md:text-[clamp(44px,5.6vw,112px)]">
          <span className="sr-only">{P.h1}</span>
          {/* Компьютер и телефон: свои переносы, чтобы длинные слова не рвались */}
          <span aria-hidden="true" className="hidden md:block">
            <Lines lines={withDot(P.h1Lines.wide)} delay={0.1} stagger={0.08} lineClass="whitespace-nowrap" />
          </span>
          <span aria-hidden="true" className="block md:hidden">
            <Lines lines={withDot(P.h1Lines.narrow)} delay={0.1} stagger={0.07} lineClass="whitespace-nowrap" />
          </span>
        </h1>

        <div className="flex flex-col gap-8 md:max-w-[52%]">
          <m.p {...fade(0.55)} data-fx-guard className="t-lead max-w-[36ch] text-ink-2">{typo(P.lead)}</m.p>
          <m.div {...fade(0.7)} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <BtnLink href="#contact" variant="dark" icon="right">{P.cta}</BtnLink>
            {P.secondary ? (
              <BtnLink href={P.secondary.href} external={P.secondary.external} variant="line" icon={P.secondary.external ? 'out' : undefined}>{P.secondary.label}</BtnLink>
            ) : (
              <BtnLink href="#what" variant="line">Что входит</BtnLink>
            )}
          </m.div>
          <m.ul {...fade(0.85)} data-fx-guard className="grid grid-cols-3 gap-x-[var(--gutter)]">
            {P.facts.map((f) => (
              <li key={f.k} className="border-t border-line-strong pt-3">
                <p className="t-stat text-[clamp(18px,1.5vw,22px)]">{f.v}</p>
                <p className="t-sm mt-1.5 text-muted">{typo(f.k)}</p>
              </li>
            ))}
          </m.ul>
        </div>
      </div>
    </section>
  );
}

/** Где ищут: строки-каналы, как услуги на главной. Клик — в заявку. */
function Channels({ P }: { P: Page }) {
  return (
    <section id="where" aria-labelledby="where-title" className="py-24 md:py-32">
      <div className="wrap">
        <div className="grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-6 pb-12 md:pb-16">
          <div className="col-span-12 md:col-span-8">
            <Kicker n="01">{P.channels.kicker}</Kicker>
            <h2 id="where-title" className="t-h2 mt-6">
              <Lines lines={[P.channels.title[0], <span className="dim">{P.channels.title[1]}</span>]} inView />
            </h2>
          </div>
          <p className="t-lead col-span-12 max-w-[34ch] text-ink-2 md:col-span-4">{typo(P.channels.lead)}</p>
        </div>
        <ul className="border-t border-ink">
          {P.channels.items.map((c, i) => {
            const row = 'group relative grid w-full grid-cols-12 items-center gap-x-[var(--gutter)] gap-y-3 overflow-hidden py-7 text-left md:py-9';
            const body = (
              <>
                <span aria-hidden="true" className="absolute inset-0 origin-bottom scale-y-0 bg-ink transition-transform duration-[600ms] ease-[var(--ease-expo)] group-hover:scale-y-100" />
                <span className="mono relative col-span-12 text-muted transition-colors duration-500 group-hover:text-white/60 md:col-span-1 md:pl-3">0{i + 1}</span>
                <span className="t-h3 relative col-span-12 whitespace-nowrap !text-[calc((100vw-2*var(--gutter))/7.6)] transition-[color,transform] duration-500 ease-[var(--ease-expo)] group-hover:translate-x-3 group-hover:text-white md:col-span-6 md:!text-[min(4.3vw,78px)]">
                  {c.title}
                </span>
                <span className="relative col-span-12 max-w-[40ch] md:col-span-4">
                  <span className="t-body block text-ink-2 transition-colors duration-500 group-hover:text-white/80">{typo(c.line)}</span>
                  {c.href && (
                    <span className="label mt-4 inline-flex items-center gap-2 text-ink transition-colors duration-500 group-hover:text-accent">
                      <span className="dot border-accent bg-accent" aria-hidden="true" />
                      Подробнее
                      <ArrowRight className="ico !h-4 !w-4 transition-transform duration-500 group-hover:translate-x-1" />
                    </span>
                  )}
                </span>
                <span className="relative col-span-1 hidden justify-self-end pr-3 md:block">
                  <span className={`grid h-12 w-12 place-items-center rounded-full border transition-all duration-500 group-hover:-rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-ink ${c.href ? 'border-ink bg-ink text-white' : 'border-current'}`}>
                    <ArrowRight />
                  </span>
                </span>
              </>
            );
            return (
              <li key={c.title} className="border-b border-ink">
                {c.href ? (
                  <a href={c.href} className={row}>{body}</a>
                ) : (
                  <button type="button" onClick={() => toLead(P)} className={row}>{body}</button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** Что входит: шесть пунктов двумя колонками на линиях */
function What({ P }: { P: Page }) {
  return (
    <section id="what" aria-labelledby="what-title" className="pb-24 md:pb-32">
      <div className="wrap">
        <div className="pb-12 md:pb-16">
          <Kicker n="02">Что делаем</Kicker>
          <h2 id="what-title" className="t-h2 mt-6">
            <Lines lines={[P.work.title[0], <span className="dim">{P.work.title[1]}</span>]} inView />
          </h2>
        </div>
        <ul className="grid gap-x-[var(--gutter)] border-t border-ink md:grid-cols-2 lg:grid-cols-3">
          {P.work.items.map((w, i) => (
            <li key={w.title} className="border-b border-line py-8 md:pr-6">
              <p className="mono flex items-center gap-3 text-muted">
                <span className={`dot ${i === 0 ? 'border-accent bg-accent' : ''}`} aria-hidden="true" />0{i + 1}
              </p>
              <h3 className="mt-6 text-[clamp(22px,2vw,30px)] font-[720] leading-[1.1] tracking-[-0.03em]">{typo(w.title)}</h3>
              <p className="t-body mt-3 max-w-[38ch] text-ink-2">{typo(w.line)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Как работаем: четыре шага колонками, на чёрном */
function Steps({ P }: { P: Page }) {
  return (
    <section id="steps" data-theme="dark" aria-labelledby="steps-title" className="bg-ink py-24 text-white md:py-32">
      <div className="wrap">
        <div className="pb-12 md:pb-16">
          <Kicker n="03" dark>Как работаем</Kicker>
          <h2 id="steps-title" className="t-h2 mt-6">
            <Lines lines={[P.steps.title[0], <span className="text-white/45">{P.steps.title[1]}</span>]} inView />
          </h2>
        </div>
        <ol className="grid gap-x-[var(--gutter)] border-t border-white/30 sm:grid-cols-2 lg:grid-cols-4">
          {P.steps.items.map((s, i) => (
            <li key={s.title} className="border-b border-white/15 py-8 lg:border-b-0">
              <p className="mono text-white/55">{s.when}</p>
              <p className="t-stat mt-8 text-[clamp(56px,5vw,88px)] leading-none">
                0{i + 1}
                {i === P.steps.items.length - 1 && <Dot />}
              </p>
              <h3 className="mt-6 text-[24px] font-[720] tracking-[-0.03em]">{s.title}</h3>
              <p className="t-body mt-2 max-w-[30ch] text-white/70">{typo(s.line)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Частые вопросы: раскрывающиеся строки */
function Faq({ P }: { P: Page }) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="pb-24 md:pb-32">
      <div className="wrap grid grid-cols-12 gap-x-[var(--gutter)] gap-y-10">
        <div className="col-span-12 lg:col-span-4">
          <Kicker n="06">Вопросы</Kicker>
          <h2 id="faq-title" className="t-h2 mt-6 lg:!text-[clamp(40px,4.4vw,80px)]">
            <Lines lines={['Частые', <span className="dim">вопросы</span>]} inView />
          </h2>
        </div>
        <div className="col-span-12 border-t border-ink lg:col-span-8">
          {P.faq.map((f) => (
            <details key={f.q} className="group border-b border-line">
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-6 py-5 text-[clamp(19px,1.6vw,24px)] font-[680] tracking-[-0.025em] [&::-webkit-details-marker]:hidden">
                {typo(f.q)}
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

/** Своя цена страницы: одна колонка с тем же видом, что у тарифов, и ссылка на тарифы сайта */
function Offer({ P, o }: { P: Page; o: NonNullable<Page['offer']> }) {
  return (
    <section id="prices" aria-labelledby="prices-title" className="pb-24 md:pb-32">
      <div className="wrap">
        <div className="grid grid-cols-12 items-end gap-x-[var(--gutter)] gap-y-6 pb-12 md:pb-16">
          <div className="col-span-12 md:col-span-8">
            <Kicker n="05">Цена</Kicker>
            <h2 id="prices-title" className="t-h2 mt-6">
              <Lines lines={['Одна цена,', <span className="dim">без&nbsp;сюрпризов</span>]} inView />
            </h2>
          </div>
          <p className="t-lead col-span-12 max-w-[34ch] text-ink-2 md:col-span-4">{typo('Цену называем до начала работ и не меняем.')}</p>
        </div>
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
            <ul className="border-t border-line">
              {o.includes.map((x) => (
                <li key={x} className="t-body flex gap-3 border-b border-line py-3">
                  <span className="mt-[0.6em] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-ink" aria-hidden="true" />
                  {typo(x)}
                </li>
              ))}
            </ul>
            <p className="t-sm mt-5 text-muted">{typo(o.note)}</p>
          </div>
          <div className="col-span-12 flex flex-col gap-4 md:col-span-5 lg:col-span-3 lg:justify-end">
            <Btn variant="accent" icon="right" className="w-full" onClick={() => toLead(P)}>{P.cta}</Btn>
            <a href="/#prices" className="ulink t-sm inline-flex min-h-[44px] items-center gap-2 self-start text-ink-2 hover:text-ink">
              Нужен ещё сайт? Тарифы от&nbsp;{rub(minPrice)}
              <ArrowRight className="ico !h-4 !w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function ServicePageView({ P }: { P: Page }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-white">
        Перейти к содержанию
      </a>
      <Header home="/" />
      <main id="main">
        <Hero P={P} />
        <Stripes className="pb-[clamp(5px,0.7vw,10px)]" />
        <Channels P={P} />
        <What P={P} />
        <Steps P={P} />
        <Works n="04" />
        {P.offer ? <Offer P={P} o={P.offer} /> : <Pricing n="05" />}
        <Faq P={P} />
        <Stripes className="pb-[clamp(5px,0.7vw,10px)]" />
        <Contact n="07" />
      </main>
      <Footer />
      <MobileBar />
    </>
  );
}
