import { useReveal } from '../../lib/reveal';
import { index } from './Lines';

const HEIGHTS = [1, 2, 4, 7, 12, 19];

/**
 * Полосы скорости перед тёмным блоком (мотив из референса).
 * Каждая следующая толще; последняя стыкуется с чёрным блоком под ней.
 */
export function Stripes() {
  const ref = useReveal<HTMLDivElement>('0px 0px -8% 0px');
  return (
    <div ref={ref} aria-hidden="true" className="stripes pb-[clamp(5px,0.7vw,10px)]">
      {HEIGHTS.map((h, i) => (
        <i key={h} style={{ height: h, ...index(i) }} />
      ))}
    </div>
  );
}
