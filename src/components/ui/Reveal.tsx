import { m, useReducedMotion } from "motion/react";
import type { ReactNode } from 'react';

/** Мягкое появление блока один раз при прокрутке. Без движения — если в системе выключена анимация. */
export function Reveal({ children, delay = 0, className, as = 'div' }: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'li' | 'header' }) {
  const reduce = useReducedMotion();
  const C = m[as];
  if (reduce) return <C className={className}>{children}</C>;
  return (
    <C
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </C>
  );
}
