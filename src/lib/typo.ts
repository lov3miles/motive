import { createElement, type ReactNode } from 'react';

/** Неразрывный пробел после коротких слов и перед тире — чтобы «в», «и», «на» не висели в конце строки */
export function spaces(s: string): string {
  const words = s.split(' ');
  // Короткое слово или число, в том числе после скобки или кавычки
  const sticks = (w: string) => /^[(«"]?([А-Яа-яЁёA-Za-z]{1,2}|\d+)$/.test(w);
  return words.reduce((out, w, i) => out + (sticks(words[i - 1]) || w.startsWith('—') ? '\u00a0' : ' ') + w);
}

/** То же плюс «Telegram-бот» не рвётся на дефисе. Для текста внутри JSX */
export function typo(s: string): ReactNode {
  const parts = spaces(s).split(/(Telegram-[а-яё]+)/);
  if (parts.length === 1) return parts[0];
  return parts.map((t, i) => (i % 2 ? createElement('span', { key: i, className: 'whitespace-nowrap' }, t) : t));
}
