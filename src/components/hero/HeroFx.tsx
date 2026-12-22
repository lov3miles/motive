import { useEffect, useRef, type RefObject } from 'react';

/**
 * Холсты дыма и искр поверх колеса. Сам эффект лежит в ./fx и приходит отдельным файлом,
 * когда текст уже на экране и браузер освободился: первый экран его не ждёт.
 */
export function HeroFx({ host, className = '' }: { host: RefObject<HTMLElement | null>; className?: string }) {
  const smoke = useRef<HTMLCanvasElement>(null);
  const sparks = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    const run = () => {
      import('./fx').then(({ startFx }) => {
        if (!gone && host.current && smoke.current && sparks.current) stop = startFx({ root: host.current, smoke: smoke.current, sparks: sparks.current });
      }).catch(() => {}); // сеть оборвалась: страница работает и без колеса
    };
    // В Safari события «браузер свободен» нет — короткая пауза
    const idle = 'requestIdleCallback' in window;
    const id = idle ? requestIdleCallback(run, { timeout: 800 }) : setTimeout(run, 150);
    return () => {
      gone = true;
      if (idle) cancelIdleCallback(id as number);
      else clearTimeout(id);
      stop?.();
    };
  }, [host]);

  return (
    <div aria-hidden="true" className={`pointer-events-none z-[1] ${className}`}>
      <canvas ref={smoke} className="hero-smoke absolute inset-0 h-full w-full" />
      <canvas ref={sparks} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
