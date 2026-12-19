import { useRef } from 'react';
import { m, useReducedMotion } from 'motion/react';
import { Lines } from './ui/Lines';
import { BtnLink } from './ui/Btn';
import { Wheel } from './hero/Wheel';
import { HeroFx } from './hero/HeroFx';
import { rub, typo } from '../lib/typo';
import { minPrice } from '@brand/offer';

const EASE = [0.16, 1, 0.3, 1] as const;

const Dot = () => <span className="ml-[0.06em] inline-block h-[0.16em] w-[0.16em] rounded-full bg-accent align-baseline" aria-hidden="true" />;

const facts = [
  { v: '7\u00a0дней', k: 'до запуска' },
  { v: `от\u00a0${rub(minPrice)}`, k: 'за сайт' },
  { v: 'На\u00a0нас', k: 'хостинг и поддержка' },
];

export function Hero() {
  const reduce = useReducedMotion();
  const host = useRef<HTMLElement>(null);
  const fade = (d: number) => ({
    initial: reduce ? false : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, ease: EASE, delay: d },
  });

  return (
    <section ref={host} id="top" aria-labelledby="hero-title" className="relative flex min-h-[100svh] flex-col overflow-hidden pt-[var(--header-h)]">
      {/* Фон: дым от шины и серый диск, оба под текстом */}
      <HeroFx host={host} className="absolute inset-0 h-full w-full" />
      <div
        className="pointer-events-none absolute bottom-[1.5%] right-[-44vw] aspect-square w-[104vw] wheel-ghost md:right-[-26vw] md:w-[72vw] md:landscape:bottom-auto md:landscape:right-[-12vw] md:landscape:top-[46%] md:landscape:-translate-y-1/2 md:landscape:w-[min(60vw,104vh)]"
      >
        <m.div className="h-full w-full" initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 2.2, ease: EASE, delay: 0.2 }}>
          <Wheel className="h-full w-full" />
        </m.div>
      </div>

      <div className="wrap relative z-10 flex flex-1 flex-col justify-center gap-10 pb-12 md:py-16">
        <h1 id="hero-title" data-fx-guard className="t-hero text-[calc((100vw-2*var(--gutter))/9.3)] md:max-w-[62%] md:text-[clamp(44px,5vw,104px)]">
          <span className="sr-only">Цифровое продвижение и автоматизация для автосервисов</span>
          {/* Компьютер и планшет: четыре строки */}
          <span aria-hidden="true" className="hidden md:block">
            <Lines
              lines={['Цифровое', 'продвижение', 'и\u00a0автоматизация', <>для&nbsp;автосервисов<Dot /></>]}
              delay={0.1}
              stagger={0.08}
              lineClass="whitespace-nowrap"
            />
          </span>
          {/* Телефон: длинные слова по одному на строку, чтобы ничего не рвалось */}
          <span aria-hidden="true" className="block md:hidden">
            <Lines
              lines={['Цифровое', 'продвижение\u00a0и', 'автоматизация', 'для', <>автосервисов<Dot /></>]}
              delay={0.1}
              stagger={0.07}
              lineClass="whitespace-nowrap"
            />
          </span>
        </h1>

        <div className="flex flex-col gap-8 md:max-w-[52%]">
          <m.p {...fade(0.55)} data-fx-guard className="t-lead max-w-[34ch] text-ink-2">
            {typo('Привлекаем клиентов и ставим бизнес на поток. Делаем сайты с онлайн-записью и присылаем заявки вам в Telegram.')}
          </m.p>
          <m.div {...fade(0.7)} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <BtnLink href="#contact" variant="dark" icon="right">Обсудить проект</BtnLink>
            <BtnLink href="#works" variant="line">Посмотреть работы</BtnLink>
          </m.div>
          <m.ul {...fade(0.85)} data-fx-guard className="grid grid-cols-3 gap-x-[var(--gutter)]">
            {facts.map((f) => (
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
