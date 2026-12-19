/** Маленькая шина событий между секциями: услуга или тариф → форма */
import type { Interest } from '@brand/offer';

export type InterestPick = { interest: Interest; label: string };

type Events = {
  'lead:interest': InterestPick;
};

export function emit<K extends keyof Events>(name: K, detail: Events[K]) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function on<K extends keyof Events>(name: K, fn: (detail: Events[K]) => void) {
  const h = (e: Event) => fn((e as CustomEvent<Events[K]>).detail);
  window.addEventListener(name, h);
  return () => window.removeEventListener(name, h);
}

export function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

/** Перейти к заявке и поставить курсор в поле контакта */
export function goToLead() {
  goTo('contact');
  document.getElementById('lead-contact')?.focus({ preventScroll: true });
}
