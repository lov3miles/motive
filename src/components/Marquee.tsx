import { useEffect } from 'react';
import { useOnScreen } from '../hooks/useInView';

const items = ['СТО', 'Кузовной ремонт', 'Покраска', 'Детейлинг', 'Шиномонтаж', 'Автоэлектрика', 'Автомойки'];

/** Бегущая строка с нишами: крутит CSS, прокрутка страницы её подгоняет. Вне экрана стоит */
export function Marquee() {
  const [box, on] = useOnScreen<HTMLDivElement>();

  useEffect(() => {
    const run = box.current?.querySelector('.marquee-track')?.getAnimations?.()[0];
    if (!on || !run) return;
    let rate = 1, raf = 0, y = scrollY, at = performance.now();
    const calm = () => {
      rate += (1 - rate) * 0.06;
      run.updatePlaybackRate(rate < 1.02 ? 1 : rate);
      raf = rate < 1.02 ? 0 : requestAnimationFrame(calm);
    };
    const push = () => {
      const now = performance.now();
      const v = Math.abs(scrollY - y) / Math.max(16, now - at);
      y = scrollY;
      at = now;
      rate = Math.max(rate, Math.min(6, 1 + v * 2));
      if (!raf) raf = requestAnimationFrame(calm);
    };
    window.addEventListener('scroll', push, { passive: true });
    return () => {
      window.removeEventListener('scroll', push);
      cancelAnimationFrame(raf);
      run.updatePlaybackRate(1);
    };
  }, [box, on]);

  const row = (key: number) => (
    <span key={key} className="flex shrink-0 items-center">
      {items.map((t) => (
        <span key={t} className="flex items-center">
          <span className="px-[0.45em]">{t}</span>
          <span className="inline-block h-[0.22em] w-[0.22em] rounded-full bg-accent" />
        </span>
      ))}
    </span>
  );

  return (
    <div ref={box} data-theme="dark" data-play={on || undefined} className="overflow-hidden border-y border-ink bg-ink py-4 text-white md:py-5">
      <p className="sr-only">Работаем с: {items.join(', ')}</p>
      <div className="marquee-track t-hero text-[clamp(28px,4vw,60px)] !leading-none" aria-hidden="true">
        {[0, 1, 2, 3].map(row)}
      </div>
    </div>
  );
}
