import { useEffect, useState } from 'react';
import { site } from '@brand/site';
import { legalReady } from '@brand/legal';
import { on } from '../lib/bus';
import { getConsent, setConsent } from '../lib/metrika';
import { typo } from '../lib/typo';

/** Маленькая плашка про Метрику: до «Да» счётчик не грузится. Обе кнопки равноценны, отказ ничего не ломает */
export function Consent() {
  // auto — спросили сами одной строкой, manual — человек открыл подробности (вопросом или кнопкой «Статистика»)
  const [open, setOpen] = useState<false | 'auto' | 'manual'>(false);
  const [nearForm, setNearForm] = useState(false);

  useEffect(() => {
    if (!site.metrika || !site.metrikaConsent) return;
    const off = on('consent:open', () => setOpen('manual'));
    if (getConsent() !== null) return off;
    // Если человек уже открыл плашку сам из подвала, не подменяем её
    const show = () => setOpen((v) => v || 'auto');
    // Не закрываем первый экран: спрашиваем, когда человек начал листать или уже осмотрелся
    const ask = () => {
      if (window.scrollY < window.innerHeight * 0.4) return;
      done();
      show();
    };
    const t = window.setTimeout(show, 10_000);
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
  const btn = 'min-h-[36px] min-w-[44px] rounded-full px-3 font-[620] transition-colors hover:bg-ink hover:text-white';
  return (
    <div data-consent-host>
      <section
        data-consent
        aria-label="Статистика посещений"
        className="appear fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-3 z-40 max-w-[calc(100vw-24px)] rounded-[20px] border border-line-strong bg-paper py-0.5 pl-4 pr-1 text-[13px] leading-[1.4] text-ink sm:left-[var(--gutter)]"
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-expanded={open === 'manual'}
            onClick={() => setOpen((v) => (v === 'manual' ? 'auto' : 'manual'))}
            className="min-h-[36px] pr-1 text-left text-ink-2 underline decoration-line-strong decoration-dotted underline-offset-4 hover:text-ink"
          >
            Включить Яндекс Метрику?
          </button>
          <button type="button" onClick={() => choose('yes')} className={btn}>Да</button>
          <button type="button" onClick={() => choose('no')} className={btn}>Нет</button>
        </div>
        {open === 'manual' && (
          <p className="max-w-[300px] pb-2.5 pr-3 text-muted">
            {typo('Она записывает посещение и движения по странице, так мы видим, что неудобно. Ваш контакт в запись не попадёт. Ответ можно поменять внизу страницы, кнопка «Статистика».')}
            {legalReady && <> <a href="/privacy/" className="underline underline-offset-4">Подробнее</a></>}
          </p>
        )}
      </section>
    </div>
  );
}
