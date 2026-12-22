import { useEffect, useState } from 'react';
import { site } from '@brand/site';
import { legalReady } from '@brand/legal';
import { on } from '../lib/bus';
import { getConsent, setConsent } from '../lib/metrika';
import { typo } from '../lib/typo';

/** Плашка про Метрику: до «Разрешить» счётчик не грузится. Обе кнопки равноценны, отказ ничего не ломает */
export function Consent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!site.metrika || !site.metrikaConsent) return;
    const off = on('consent:open', () => setOpen(true));
    if (getConsent() !== null) return off;
    // Не закрываем первый экран: спрашиваем, когда человек начал листать или уже осмотрелся
    const ask = () => {
      if (window.scrollY < window.innerHeight * 0.4) return;
      done();
      setOpen(true);
    };
    const t = window.setTimeout(() => setOpen(true), 10_000);
    const done = () => {
      clearTimeout(t);
      window.removeEventListener('scroll', ask);
    };
    window.addEventListener('scroll', ask, { passive: true });
    return () => {
      off();
      done();
    };
  }, []);

  if (!open) return null;
  const choose = (v: 'yes' | 'no') => {
    setOpen(false);
    setConsent(v);
  };
  const btn = 'min-h-[44px] flex-1 rounded-full border border-ink px-5 text-[15px] font-[620] transition-colors hover:bg-ink hover:text-white';
  return (
    <section
      data-consent
      aria-label="Статистика посещений"
      className="appear fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 rounded-[18px] border border-line-strong bg-paper p-4 text-ink shadow-[0_18px_50px_-18px_rgb(0_0_0/0.35)] sm:inset-x-[var(--gutter)] sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-6"
    >
      <p className="t-sm max-w-[88ch] text-ink-2">
        {typo('Включить Яндекс Метрику? Она записывает посещение и движения по странице, так мы видим, что неудобно. То, что вы пишете в форме, в запись не попадает.')}
        {legalReady && <> <a href="/privacy/" className="underline underline-offset-4">Подробнее</a></>}
      </p>
      <div className="mt-4 flex shrink-0 gap-2 sm:mt-0">
        <button type="button" onClick={() => choose('yes')} className={btn}>Разрешить</button>
        <button type="button" onClick={() => choose('no')} className={btn}>Не нужно</button>
      </div>
    </section>
  );
}
