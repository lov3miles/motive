/** Неразрывный пробел после коротких слов и перед тире — чтобы «в», «и», «на» не висели в конце строки */
export function typo(s: string): string {
  return s
    .replace(/(^|[\s(«"])([А-Яа-яЁёA-Za-z]{1,2}|\d+)\s/g, '$1$2\u00a0')
    .replace(/(^|[\s(«"])([А-Яа-яЁёA-Za-z]{1,2})\s/g, '$1$2\u00a0')
    .replace(/\s—/g, '\u00a0—');
}

export const rub = (n: number) => `${n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0')}\u00a0₽`;
