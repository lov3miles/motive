import { useEffect, useRef } from 'react';

/**
 * Появление при прокрутке без риска потерять текст.
 * Содержимое видно всегда: в готовом HTML, без JavaScript и при ошибке загрузки скриптов.
 * Прячем (data-reveal="wait") только то, что ещё ниже экрана, и показываем, когда до него докрутили.
 * Сами движения описаны в index.css.
 */
export function useReveal<T extends HTMLElement>(margin = '0px 0px -12% 0px') {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.reveal = 'wait';
    const io = new IntersectionObserver(
      ([e]) => {
        // Выше экрана (перешли по якорю мимо) — тоже показываем
        if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
        el.dataset.reveal = 'in';
        io.disconnect();
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      delete el.dataset.reveal;
    };
  }, [margin]);
  return ref;
}
