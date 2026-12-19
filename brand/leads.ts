/**
 * Куда уходит заявка из формы.
 * 'link' — открываем чат в Telegram/WhatsApp с готовым текстом (сервер не нужен).
 * 'api'  — отправка на свой сервер (VITE_LEAD_API_URL), который пересылает заявку боту студии.
 *          Токен бота хранится только на сервере, в сайт он не попадает.
 */
export const leads = {
  mode: (import.meta.env.VITE_LEAD_API_URL ? 'api' : 'link') as 'api' | 'link',
  apiUrl: (import.meta.env.VITE_LEAD_API_URL as string | undefined) ?? '',
};
