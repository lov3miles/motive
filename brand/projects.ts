/**
 * Наши работы. Скрины лежат в public/shots (обновить: npm run shots).
 * enabled: false — карточка не показывается (например, сайт ещё не опубликован).
 */

export type Project = {
  id: string;
  enabled: boolean;
  name: string;
  /** Реальный заказ или демо — пишем честно */
  status: 'client' | 'demo';
  niche: string;
  city?: string;
  summary: string;
  features: string[];
  /** Адрес сайта для кнопки «Открыть сайт» */
  url: string;
  /** Что открывается во встроенном окне. Пусто — только ссылка (сайт запрещает встраивание). */
  previewUrl?: string;
  previewNote?: string;
  /** Ссылка на Telegram-бота, если есть демо-бот */
  bot?: string;
  /** Длинные скрины для рамок (public/shots/<feed>.avif и <feedMobile>.avif). Пусто — карточка без превью. */
  feed?: string;
  feedMobile?: string;
};

export const projects: Project[] = [
  {
    id: 'formbrix',
    enabled: true,
    name: 'FORMBRIX',
    status: 'client',
    niche: 'Кузовной ремонт',
    city: 'Челябинск',
    summary: 'Сайт с онлайн-записью и двумя Telegram-ботами для кузовного цеха.',
    features: ['Онлайн-запись', 'Схема кузова с ценами', 'Заявки в Telegram'],
    url: 'https://formbrix.ru',
    previewUrl: 'https://lov3miles.github.io/bodyshop/',
    previewNote:
      'Демо на основе сайта FORMBRIX: название, цены и фото условные. Заявки уходят в тестового бота, а не в настоящий цех. Имя и телефон можно вписать вымышленные.',
    bot: 'kuzovnoy_tseh_demo_bot',
    feed: 'formbrix-long',
    feedMobile: 'formbrix-m-long',
  },
  {
    id: 'paintshop',
    enabled: true,
    name: 'Свежий слой',
    status: 'demo',
    niche: 'Малярная мастерская',
    summary: 'Сайт малярки с примерочной цвета и онлайн-записью.',
    features: ['Примерочная цвета', 'Расчёт цены', 'Онлайн-запись'],
    url: 'https://lov3miles.github.io/paintshop/',
    previewUrl: 'https://lov3miles.github.io/paintshop/',
    previewNote: 'Демо-проект: заявки из записи никуда не отправляются.',
    feed: 'paint-long',
    feedMobile: 'paint-m-long',
  },
  {
    id: 'carwash',
    // Включить, когда сайт опубликуют по адресу ниже, и снять скрины (npm run shots)
    enabled: false,
    name: 'Блик',
    status: 'demo',
    niche: 'Автомойка и химчистка',
    summary: 'Сайт мойки с прайсом по классу машины и онлайн-записью.',
    features: ['Сайт', 'Прайс по классу машины', 'Онлайн-запись'],
    url: 'https://lov3miles.github.io/carwash/',
    previewUrl: 'https://lov3miles.github.io/carwash/',
    previewNote: 'Демо-проект: заявки из записи никуда не отправляются.',
    // feed: 'carwash-long', feedMobile: 'carwash-m-long',
  },
];
