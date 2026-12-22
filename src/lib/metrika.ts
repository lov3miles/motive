import { site } from '@brand/site';

/** Цели Яндекс Метрики. Их же нужно завести в интерфейсе: Цели → JavaScript-событие, идентификатор как здесь. */
export type Goal = 'lead_form' | 'click_telegram' | 'click_whatsapp' | 'click_email' | 'demo_open';

type Ym = ((...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
const w = () => window as unknown as { ym?: Ym };

const KEY = 'motive-metrika';
export type Consent = 'yes' | 'no' | null;

export function getConsent(): Consent {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'yes' || v === 'no' ? v : null;
  } catch {
    return null;
  }
}

/** Решение посетителя. «Да» включает счётчик сразу; отказ после согласия — перезагрузкой, чтобы счётчик точно исчез */
export function setConsent(v: 'yes' | 'no') {
  // Смотрим и на сам счётчик: если хранилище закрыто, прошлое «да» нигде не записано
  const was = getConsent() === 'yes' || !!w().ym;
  try {
    localStorage.setItem(KEY, v);
  } catch {
    // Хранилище закрыто: решение действует до конца визита
  }
  if (v === 'yes') loadMetrika();
  else if (was) location.reload();
}

function loadMetrika() {
  if (!site.metrika || w().ym) return;
  const ym: Ym = (...args) => {
    (ym.a ??= []).push(args);
  };
  ym.l = Date.now();
  w().ym = ym;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://mc.yandex.ru/metrika/tag.js';
  document.head.append(s);
  // trackLinks выключен: в адресах t.me и wa.me лежит текст заявки, в отчёты он попасть не должен
  ym(site.metrika, 'init', { webvisor: true, clickmap: true, accurateTrackBounce: true, trackLinks: false });
}

/** Счётчик грузится после страницы и, если так настроено в brand/site.ts, только с согласия */
export function startMetrika() {
  if (!site.metrika || (site.metrikaConsent && getConsent() !== 'yes')) return;
  if (document.readyState === 'complete') loadMetrika();
  else window.addEventListener('load', loadMetrika, { once: true });
}

export function goal(name: Goal, params?: Record<string, string>) {
  if (site.metrika) w().ym?.(site.metrika, 'reachGoal', name, params);
}

/** Клики по ссылкам на мессенджеры и почту по всему сайту: меню, контакты, демо-бот. */
export function trackContactLinks() {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') ?? '';
    if (href.startsWith('https://t.me/')) goal('click_telegram', { to: href.slice(13).split('?')[0] });
    else if (href.startsWith('https://wa.me/')) goal('click_whatsapp');
    else if (href.startsWith('mailto:')) goal('click_email');
  });
}
