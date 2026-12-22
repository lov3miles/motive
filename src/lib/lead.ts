import { leads } from '@brand/leads';
import { contacts } from '@brand/site';
import { mailLink, tgLink, waLink } from './links';

export type Lead = { contact: string; interest?: string };
export type Channel = 'telegram' | 'whatsapp' | 'email';

export function leadText(l: Lead): string {
  return [
    'Здравствуйте! Хочу обсудить проект для своего автосервиса.',
    l.interest ? `Интересует: ${l.interest}` : '',
    `Мой контакт: ${l.contact}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * api — POST на свой сервер (он пересылает в Telegram-бота студии; токен живёт только на сервере).
 * link — открываем чат или письмо с готовым текстом: заявка уйдёт, только когда человек нажмёт «Отправить».
 */
export async function sendLeadApi(l: Lead): Promise<boolean> {
  if (leads.mode !== 'api' || !leads.apiUrl) return false;
  try {
    const r = await fetch(leads.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...l, source: 'motive-site' }),
      signal: AbortSignal.timeout(10_000),
    });
    return r.ok;
  } catch {
    return false;
  }
}

export const leadLink = (l: Lead, channel: Channel) =>
  channel === 'telegram'
    ? tgLink(contacts.telegram, leadText(l))
    : channel === 'whatsapp'
      ? waLink(leadText(l))
      : mailLink('Проект для автосервиса', leadText(l));
