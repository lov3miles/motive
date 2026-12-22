import { useRef, type ReactNode } from 'react';
import { Dot, Lines } from './ui/Lines';
import { Wheel } from './hero/Wheel';
import { HeroFx } from './hero/HeroFx';
import { MotionToggle } from './MotionToggle';
import { typo } from '../lib/typo';

type Props = {
  h1Lines: readonly string[];
  lead: string;
  facts: readonly { v: string; k: string }[];
  /** Название страницы услуги: над заголовком появятся крошки «MOTIVE / …» */
  crumb?: string;
  /** Кнопки */
  children: ReactNode;
};

/** Первый экран. Один и тот же на главной и на страницах услуг: дым и колесо под текстом */
export function Hero({ h1Lines, lead, facts, crumb, children }: Props) {
  const host = useRef<HTMLElement>(null);
  const last = h1Lines.length - 1;
  return (
    <section ref={host} id="top" aria-labelledby="hero-title" className="relative flex min-h-[100svh] flex-col overflow-hidden pt-[var(--header-h)]">
      <HeroFx host={host} className="absolute inset-0 h-full w-full" />
      <div
        data-wheel
        className="pointer-events-none absolute bottom-[1.5%] right-[-44vw] aspect-square w-[104vw] wheel-ghost md:right-[-26vw] md:w-[72vw] md:landscape:bottom-auto md:landscape:right-[-17vw] md:landscape:top-[46%] md:landscape:-translate-y-1/2 md:landscape:w-[min(60vw,104vh)]"
      >
        <div className="wheel-in h-full w-full">
          <Wheel className="h-full w-full" />
        </div>
      </div>

      <div className="wrap relative z-10 flex flex-1 flex-col justify-center gap-10 pb-[76px] md:gap-[min(2.5rem,4.4vh)] md:py-[min(4rem,5vh)]">
        {crumb && (
          <nav aria-label="Вы здесь" className="mono flex items-center gap-2 text-muted" data-fx-guard>
            <a href="/" className="ulink inline-flex min-h-[44px] items-center hover:text-ink">MOTIVE</a>
            <span aria-hidden="true">/</span>
            <span className="text-ink" aria-current="page">{crumb}</span>
          </nav>
        )}
        <h1 id="hero-title" data-fx-guard className={`t-hero t-first w-fit ${crumb ? '-mt-4' : ''}`}>
          <Lines onLoad lines={h1Lines.map((l, i) => (i === last ? <>{l}<Dot /></> : l))} />
        </h1>

        <div className="settle flex flex-col gap-8 md:max-w-[52%] md:gap-[min(2rem,3.6vh)] md:portrait:max-w-[72%]">
          {/* Ширина в em, а не в ch: ch меняется, когда догружается шрифт, и абзац прыгает */}
          <p data-fx-guard className="t-lead max-w-[21.3em] text-ink-2">{typo(lead)}</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">{children}</div>
          <ul data-fx-guard className="grid grid-cols-3 gap-x-[var(--gutter)]">
            {facts.map((f) => (
              <li key={f.k} className="border-t border-line-strong pt-3">
                <p className="t-stat text-[clamp(14.5px,4.6vw,17px)] md:text-[clamp(17px,1.5vw,22px)]">{f.v}</p>
                <p className="t-sm mt-1.5 text-ink-2">{typo(f.k)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <MotionToggle className="absolute bottom-4 right-[var(--gutter)] z-10 md:bottom-6" />
    </section>
  );
}
