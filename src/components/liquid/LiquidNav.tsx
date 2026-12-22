import { useEffect, useRef, type MouseEventHandler, type ReactNode } from 'react';
import { motionPaused } from '../../lib/motion';
import type { Water } from './water';

export type LiquidItem = { href: string; label: ReactNode; icon?: ReactNode; play?: keyof typeof scenes; onClick?: MouseEventHandler };

/** Маленькая сценка иконки при нажатии */
const scenes = {
  pop: [{ transform: 'scale(.72)' }, { transform: 'scale(1.2)', offset: 0.6 }, { transform: 'none' }],
  spin: [{ transform: 'none' }, { transform: 'rotate(180deg)' }],
  fly: [
    { transform: 'none', opacity: 1 },
    { transform: 'translate(34px,-20px) rotate(-24deg)', opacity: 0, offset: 0.42 },
    { transform: 'translate(-30px,12px) rotate(-12deg)', opacity: 0, offset: 0.43 },
    { transform: 'none', opacity: 1 },
  ],
} satisfies Record<string, Keyframe[]>;

type Props = {
  label: string;
  items: readonly LiquidItem[];
  /** Раздел на экране, −1 — ни один из пунктов */
  active: number;
  /** Где капля отдыхает, когда ни один раздел не выбран */
  rest: number;
  dark: boolean;
  /** Иконка над подписью, во всю ширину: панель телефона */
  stacked?: boolean;
};

/** Стеклянное меню с каплей воды под текущим разделом. Обычные ссылки: работают и без скриптов */
export function LiquidNav({ label, items, active, rest, dark, stacked }: Props) {
  const nav = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const water = useRef<Water>(undefined);
  const at = active < 0 ? rest : active;
  const now = useRef({ at, dark });
  now.current = { at, dark };
  const el = (i: number) => nav.current!.querySelectorAll<HTMLElement>('.liquid-item')[i];

  useEffect(() => {
    let gone = false;
    const id = setTimeout(() => {
      import('./water').then(({ startWater }) => {
        if (gone || !nav.current || !canvas.current) return;
        water.current = startWater(nav.current, canvas.current);
        water.current.tone(now.current.dark);
        water.current.move(el(now.current.at));
      }).catch(() => {}); // не загрузилось: остаётся подсветка из CSS
    }, 600);
    return () => {
      gone = true;
      clearTimeout(id);
      water.current?.stop();
      water.current = undefined;
    };
  }, []);
  useEffect(() => water.current?.move(el(at)), [at]);
  useEffect(() => water.current?.tone(dark), [dark]);

  return (
    <nav ref={nav} aria-label={label} className="liquid" data-dark={dark || undefined} data-stacked={stacked || undefined}>
      <span className="liquid-glass" aria-hidden="true" />
      <canvas ref={canvas} className="liquid-water" aria-hidden="true" />
      {items.map((it, i) => (
        <a
          key={it.href}
          href={it.href}
          className="liquid-item"
          data-on={i === at || undefined}
          aria-current={i === active ? 'location' : undefined}
          onClick={(e) => {
            it.onClick?.(e);
            if (it.play && !motionPaused() && !matchMedia('(prefers-reduced-motion: reduce)').matches)
              e.currentTarget.querySelector('.liquid-icon')?.animate(scenes[it.play], { duration: 700, easing: 'cubic-bezier(.3,1.3,.5,1)' });
          }}
        >
          {it.icon && <span className="liquid-icon" aria-hidden="true">{it.icon}</span>}
          <span>{it.label}</span>
        </a>
      ))}
    </nav>
  );
}
