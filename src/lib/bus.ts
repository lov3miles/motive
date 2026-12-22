/** Маленькая шина событий между секциями: тариф → форма, строка услуги → пример заявки, подвал → плашка Метрики */
type Events = {
  'lead:interest': { label: string };
  'consent:open': undefined;
  'demo:open': undefined;
};

export function emit<K extends keyof Events>(name: K, detail: Events[K]) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function on<K extends keyof Events>(name: K, fn: (detail: Events[K]) => void) {
  const h = (e: Event) => fn((e as CustomEvent<Events[K]>).detail);
  window.addEventListener(name, h);
  return () => window.removeEventListener(name, h);
}

/**
 * Для ссылок href="#contact": передаёт в форму, что выбрали, и ставит курсор в поле.
 * Прокручивает сам браузер по якорю, поэтому ссылка работает и до загрузки скриптов.
 */
export const toLead = (label: string) => () => {
  emit('lead:interest', { label });
  requestAnimationFrame(() => document.getElementById('lead-contact')?.focus({ preventScroll: true }));
};
