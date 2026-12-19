import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Строки крупного заголовка выезжают из-под маски снизу.
 * inView — по прокрутке (один раз), иначе сразу при загрузке.
 */
export function Lines({ lines, delay = 0, stagger = 0.09, inView = false, lineClass = '' }: { lines: ReactNode[]; delay?: number; stagger?: number; inView?: boolean; lineClass?: string }) {
  const reduce = useReducedMotion();
  // За появлением следим по маске (внешней строке): спрятанный под ней текст браузер считает невидимым
  const trigger = inView ? { whileInView: 'show', viewport: { once: true, margin: '0px 0px -12% 0px' } } : { animate: 'show' };
  return (
    <>
      {lines
        .map((l, i) => (
          <m.span key={i} className={`block overflow-hidden pb-[0.14em] -mb-[0.14em] ${lineClass}`} initial={reduce ? false : 'hidden'} {...trigger}>
            <m.span
              className="block"
              variants={{ hidden: { y: '108%' }, show: { y: 0 } }}
              transition={{ duration: 1.15, ease: EASE, delay: delay + i * stagger }}
            >
              {l}
            </m.span>
          </m.span>
        ))
        .flatMap((el, i) => (i ? [' ', el] : [el]))}
    </>
  );
}

/** Маленькая подпись секции: (02) Работы */
export function Kicker({ n, children, dark = false }: { n: string; children: ReactNode; dark?: boolean }) {
  return (
    <p className={`mono flex items-center gap-3 ${dark ? 'text-white/60' : 'text-muted'}`}>
      <span className="dot" aria-hidden="true" />
      <span>({n})</span>
      <span className={dark ? 'text-white' : 'text-ink'}>{children}</span>
    </p>
  );
}
