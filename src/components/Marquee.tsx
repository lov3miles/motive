import { m, useAnimationFrame, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'motion/react';
import { useRef } from 'react';

const items = ['СТО', 'Кузовной ремонт', 'Покраска', 'Детейлинг', 'Шиномонтаж', 'Автоэлектрика', 'Автомойки'];

const wrap = (min: number, max: number, v: number) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

/** Бегущая строка с нишами: ускоряется и меняет направление вслед за прокруткой */
export function Marquee() {
  const reduce = useReducedMotion();
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const vel = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(vel, [0, 1000], [0, 4], { clamp: false });
  const x = useTransform(base, (v) => `${wrap(-50, 0, v)}%`);
  const dir = useRef(-1);
  const box = useRef<HTMLDivElement>(null);
  const visible = useInView(box);

  useAnimationFrame((_, delta) => {
    if (reduce || !visible) return;
    let move = dir.current * 1.6 * (delta / 1000);
    const f = factor.get();
    if (f < 0) dir.current = 1;
    else if (f > 0) dir.current = -1;
    move += dir.current * Math.abs(move) * Math.abs(f);
    base.set(base.get() + move);
  });

  const row = (
    <span className="flex shrink-0 items-center">
      {items.map((t) => (
        <span key={t} className="flex items-center">
          <span className="px-[0.45em]">{t}</span>
          <span className="inline-block h-[0.22em] w-[0.22em] rounded-full bg-accent" />
        </span>
      ))}
    </span>
  );

  return (
    <div ref={box} data-theme="dark" className="overflow-hidden border-y border-ink bg-ink py-4 text-white md:py-5">
      <p className="sr-only">Работаем с: {items.join(', ')}</p>
      <m.div className="marquee-track t-hero text-[clamp(28px,4vw,60px)] !leading-none" style={{ x }} aria-hidden="true">
        {row}
        {row}
        {row}
        {row}
      </m.div>
    </div>
  );
}
