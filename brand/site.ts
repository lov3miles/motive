/**
 * Всё про студию: название, контакты, SEO.
 * Меняется здесь — компоненты трогать не нужно.
 */
import { minPrice } from './offer.ts';

const priceText = `${minPrice.toLocaleString('ru-RU').replace(/\s/g, '\u00a0')}\u00a0₽`;

export const site = {
  name: 'MOTIVE',
  tagline: 'Цифровое продвижение и автоматизация для автосервисов',
  /** Адрес опубликованного сайта (для SEO, sitemap и превью ссылок). Без слэша в конце. */
  url: 'https://motivedigital.ru',
  year: 2026,
  /** Номер счётчика Яндекс Метрики. 0 — счётчик не ставится. */
  metrika: 115249324,

  seo: {
    title: 'Реклама и продвижение автосервиса: сайт, онлайн-запись, Telegram-бот | MOTIVE',
    description:
      `Продвижение и реклама автосервиса: сайт с онлайн-записью, Telegram-бот и заявки в Telegram для СТО, кузовного ремонта, детейлинга и шиномонтажа. Запуск за неделю, от ${priceText}.`,
    themeColor: '#F7F7F5',
  },
} as const;

/** Контакты. Пустая строка — пункт скрывается на сайте. */
export const contacts = {
  /** Основной Telegram: сюда уходит заявка из формы */
  telegram: 'lov3miles',
  whatsapp: '79956523125',
  whatsappLabel: '+7 995 652-31-25',
  email: 'rej88939@gmail.com',
  /** Демо-бот для клиентов (кузовной цех): «Попробовать настоящего бота» */
  demoBot: 'kuzovnoy_tseh_demo_bot',
} as const;

export const team = [
  { name: 'Илья', role: 'Разработка', telegram: 'lov3miles' },
  { name: 'Иван', role: 'Проекты', telegram: 'mevanusha' },
] as const;
