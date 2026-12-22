/** Первый экран главной */
import { minPrice, planPrice, rubText } from './offer.ts';

export const home = {
  h1Lines: ['Цифровое', 'продвижение', 'и\u00a0автоматизация', 'для\u00a0автосервисов'],
  lead: 'Делаем сайты с онлайн-записью, Telegram-ботов и карточки в Яндекс Картах и 2ГИС. Заявки приходят вам в Telegram.',
  facts: [
    { v: '7\u00a0дней', k: 'до\u00a0запуска' },
    { v: `от\u00a0${rubText(minPrice)}`, k: `за\u00a0сайт, с\u00a0записью от\u00a0${planPrice('zapis')}` },
    { v: 'Вся\u00a0Россия', k: 'работаем удалённо' },
  ],
} as const;
