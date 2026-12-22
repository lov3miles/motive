import { useEffect, useState } from 'react';

/** Номер раздела под линией чуть выше середины экрана, −1 — между разделами. Порядок на странице не важен */
export function useSection(hrefs: readonly string[]) {
  const [at, setAt] = useState(-1);
  const key = hrefs.join();
  useEffect(() => {
    const els = key.split(',').map((h) => (h.startsWith('#') ? document.getElementById(h.slice(1)) : null));
    const f = () => {
      const y = innerHeight * 0.4;
      setAt(els.findIndex((e) => {
        const r = e?.getBoundingClientRect();
        return !!r && r.top <= y && r.bottom > y;
      }));
    };
    f();
    addEventListener('scroll', f, { passive: true });
    addEventListener('resize', f);
    return () => {
      removeEventListener('scroll', f);
      removeEventListener('resize', f);
    };
  }, [key]);
  return at;
}
