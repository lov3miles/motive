import { m, useReducedMotion } from 'motion/react';

const HEIGHTS = [1, 2, 4, 7, 12, 19];
const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Полосы скорости перед тёмным блоком (мотив из референса).
 * Каждая следующая толще; последняя стыкуется с чёрным блоком под ней.
 */
export function Stripes({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className={`stripes ${className}`}>
      {HEIGHTS.map((h, i) => (
        <m.i
          key={h}
          style={{ height: h }}
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, margin: '0px 0px -8% 0px' }}
          transition={{ duration: 1.1, ease: EASE, delay: i * 0.07 }}
        />
      ))}
    </div>
  );
}
