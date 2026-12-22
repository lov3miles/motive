import type { PlanId } from '../offer.ts';
/** Из чего состоит отдельная страница услуги */
export type Item = { title: string; line: string; href?: string };

export type ServicePage = {
  path: string;
  /** Короткое название: хлебные крошки и ссылка в подвале */
  crumb: string;
  seo: { title: string; description: string };
  h1: string;
  /** Строки того же заголовка на первом экране: одинаковые на компьютере и телефоне */
  h1Lines: readonly string[];
  lead: string;
  cta: string;
  /** Вторая кнопка первого экрана. По умолчанию «Что входит» */
  secondary?: { label: string; href: string; external?: boolean };
  facts: readonly { v: string; k: string }[];
  channels: { kicker: string; title: readonly [string, string]; lead: string; items: readonly Item[] };
  work: { title: readonly [string, string]; items: readonly Item[] };
  steps: { title: readonly [string, string]; items: readonly { when: string; title: string; line: string }[] };
  /** Своя цена вместо трёх тарифов сайта */
  offer?: { name: string; price: number; for: string; includes: readonly string[]; note: string };
  /** Какие работы показать (id из brand/projects.ts). Остальные — по ссылке на главную */
  works: readonly string[];
  /** Работы сразу после первого экрана */
  worksFirst?: boolean;
  /** Показать пример «клиент записался — заявка у вас» */
  leadDemo?: boolean;
  /** Какой тариф выделить, если не «Запись» */
  plan?: PlanId;
  faq: readonly { q: string; a: string }[];
};
