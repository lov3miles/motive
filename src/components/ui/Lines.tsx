import { m, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Строки крупного заголовка выезжают из-под маски снизу.
 * inView — по прокрутке (один раз), иначе сразу при загрузке.
 */
export function Lines({ lines, delay = 0, stagger = 0.09, inView = false, lineClass = '' }: { lines: ReactNode[]; delay?: number; stagger?: number; inView?: boolean; lineClass?: string }) {
  const reduce = useReducedMotion();
  return (
    <>
      {lines.map((l, i) => (
        <span key={i} className={`block overflow-hidden pb-[0.14em] -mb-[0.14em] ${lineClass}`}>
          <m.span
            className="block"
            initial={reduce ? false : { y: '108%' }}
            {...(inView ? { whileInView: { y: 0 }, viewport: { once: true, margin: '0px 0px -12% 0px' } } : { animate: { y: 0 } })}
            transition={{ duration: 1.15, ease: EASE, delay: delay + i * stagger }}
          >
            {l}
          </m.span>
        </span>
      ))}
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
