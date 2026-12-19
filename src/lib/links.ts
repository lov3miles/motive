import { contacts } from '@brand/site';

export const tgLink = (user: string, text?: string) =>
  `https://t.me/${user}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const waLink = (text?: string) =>
  `https://wa.me/${contacts.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const mailLink = (subject?: string, body?: string) => {
  const q = new URLSearchParams();
  if (subject) q.set('subject', subject);
  if (body) q.set('body', body);
  const qs = q.toString().replace(/\+/g, '%20');
  return `mailto:${contacts.email}${qs ? `?${qs}` : ''}`;
};

export const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;
