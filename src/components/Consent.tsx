import { useEffect, useState } from 'react';
import { site } from '@brand/site';
import { legalReady } from '@brand/legal';
import { on } from '../lib/bus';
import { getConsent, setConsent } from '../lib/metrika';
import { typo } from '../lib/typo';

/** Плашка про Метрику: до «Разрешить» счётчик не грузится. Обе кнопки равноценны, отказ ничего не ломает */
export function Consent() {
  // auto — спросили сами, manual — открыли кнопкой «Статистика»
  const [open, setOpen] = useState<false | 'auto' | 'manual'>(false);
  const [nearForm, setNearForm] = useState(false);

  useEffect(() => {
    if (!site.metrika || !site.metrikaConsent) return;
    const off = on('consent:open', () => setOpen('manual'));
    if (getConsent() !== null) return off;
    // Не закрываем первый экран: спрашиваем, когда человек начал листать или уже осмотрелся
    const ask = () => {
      if (window.scrollY < window.innerHeight * 0.4) return;
      done();
      setOpen('auto');
    };
    const t = window.setTimeout(() => setOpen('auto'), 10_000);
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

  // Рядом с формой не мешаем: на телефоне плашка закрывала бы кнопки отправки
  useEffect(() => {
    const form = document.getElementById('contact');
    if (open !== 'auto' || !form) return;
    const io = new IntersectionObserver(([e]) => setNearForm(e.isIntersecting));
    io.observe(form);
    return () => io.disconnect();
  }, [open]);

  // Обёртка есть всегда: открытое меню выключает её, даже если плашка появится позже
  if (!open || (open === 'auto' && nearForm)) return <div data-consent-host />;
  const choose = (v: 'yes' | 'no') => {
    setOpen(false);
    setConsent(v);
  };
  const btn = 'min-h-[44px] flex-1 rounded-full border border-ink px-5 text-[15px] font-[620] transition-colors hover:bg-ink hover:text-white';
  return (
    <div data-consent-host>
      <section
        data-consent
        aria-label="Статистика посещений"
        className="appear fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 rounded-[18px] border border-line-strong bg-paper px-4 py-3 text-ink shadow-[0_18px_50px_-18px_rgb(0_0_0/0.35)] sm:inset-x-[var(--gutter)] sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-6"
      >
        <p className="t-sm max-w-[88ch] text-ink-2">
          {typo('Записать визит и движения по странице в Яндекс Метрику? Так мы увидим, что неудобно. Ваш контакт в запись не попадёт.')}
          {legalReady && <> <a href="/privacy/" className="underline underline-offset-4">Подробнее</a></>}
        </p>
        <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
          <button type="button" onClick={() => choose('yes')} className={btn}>Разрешить</button>
          <button type="button" onClick={() => choose('no')} className={btn}>Не нужно</button>
        </div>
      </section>
    </div>
  );
}
