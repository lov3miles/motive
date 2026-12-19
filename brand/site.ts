/**
 * Всё про студию: название, контакты, SEO, тарифы.
 * Меняется здесь — компоненты трогать не нужно.
 */

export const site = {
  name: 'MOTIVE',
  tagline: 'Цифровое продвижение и автоматизация для автосервисов',
  /** Адрес опубликованного сайта (для SEO, sitemap и превью ссылок). Без слэша в конце. */
  url: 'https://lov3miles.github.io/motive',
  year: 2026,

  seo: {
    title: 'MOTIVE — цифровое продвижение и автоматизация для автосервисов',
    description:
      'Сайты, онлайн-запись и заявки в Telegram для СТО, кузовного ремонта, покраски, детейлинга и шиномонтажа. Запуск за неделю, от 19 999 ₽.',
    themeColor: '#F4F4F2',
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
