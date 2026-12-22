/** Разбор поля «телефон или @ник». Без зависимостей, чтобы проверять тестами. */

export type ContactCheck = { ok: true; value: string } | { ok: false; reason: 'empty' | 'phone' | 'nick' };

/** Невидимые символы и неразрывные пробелы, которые приезжают из записной книжки вместе с номером */
const INVISIBLE = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

export function checkContact(raw: string): ContactCheck {
  const v = raw.replace(INVISIBLE, '').replace(/[\u00a0\u202f\s]+/g, ' ').replace(/[\u2010-\u2015\u2212]/g, '-').trim();
  if (!v) return { ok: false, reason: 'empty' };

  if (/^[\d\s().+-]+$/.test(v)) {
    const d = v.replace(/\D/g, '');
    // Российский номер: 10 цифр без кода или 11 с 7/8. С плюсом принимаем и другие страны (8–15 цифр).
    const ru = d.length === 10 || (d.length === 11 && /^[78]/.test(d));
    const foreign = v.startsWith('+') && !d.startsWith('7') && d.length >= 8 && d.length <= 15;
    return ru || foreign ? { ok: true, value: v } : { ok: false, reason: 'phone' };
  }

  const nick = v.replace(/^(https?:\/\/)?(t\.me|telegram\.me)\//i, '').replace(/^@/, '').replace(/\/$/, '');
  // Начали с цифры или плюса — значит, это номер с чем-то лишним («доб. 12»), про ник говорить незачем
  if (/^[+(\d]/.test(v)) return { ok: false, reason: 'phone' };

  // Ник Telegram начинается с буквы. Обычно от 5 символов, но бывают и купленные из 4
  return /^[a-z][a-z0-9_]{3,31}$/i.test(nick) ? { ok: true, value: `@${nick}` } : { ok: false, reason: 'nick' };
}

export const contactError: Record<'empty' | 'phone' | 'nick', string> = {
  empty: 'Оставьте телефон или @ник, чтобы мы могли ответить',
  phone: 'Проверьте номер: нужно 11 цифр, например +7\u00a0900\u00a0123\u201145\u201167',
  nick: 'Проверьте ник: латинские буквы, цифры и _, например @ivan_auto',
};
