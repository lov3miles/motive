export type PageKind = 'home' | 'service' | 'plain';

const home = [
  { id: 'works', href: '#works', label: 'Работы' },
  { id: 'services', href: '#services', label: 'Что делаем' },
  { id: 'prices', href: '#prices', label: 'Цены' },
  { id: 'contact', href: '#contact', label: 'Обсудить проект', short: 'Заявка' },
] as const;

/** Меню страницы: на странице услуги «Что делаем» ведёт к своему блоку, на служебных всё ведёт на главную */
export const pageNav = (kind: PageKind) =>
  home.map((n) => ({ ...n, short: 'short' in n ? n.short : undefined, cta: n.id === 'contact', href: kind === 'plain' ? `/${n.href}` : kind === 'service' && n.id === 'services' ? '#what' : n.href }));
