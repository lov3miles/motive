import { site } from '@brand/site';

/** Цели Яндекс Метрики. Их же нужно завести в интерфейсе: Цели → JavaScript-событие, идентификатор как здесь. */
export type Goal = 'lead_form' | 'click_telegram' | 'click_whatsapp' | 'click_email' | 'demo_open';

type Ym = (id: number, method: 'reachGoal', goal: string, params?: Record<string, string>) => void;

export function goal(name: Goal, params?: Record<string, string>) {
  const ym = (window as unknown as { ym?: Ym }).ym;
  if (site.metrika && ym) ym(site.metrika, 'reachGoal', name, params);
}

/** Клики по ссылкам на мессенджеры и почту по всему сайту: шапка, мобильная кнопка, контакты, демо-бот. */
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
