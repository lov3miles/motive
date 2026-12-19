/** Цифры номера, всегда начиная с 7 */
export function phoneDigits(v: string): string {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('8')) d = `7${d.slice(1)}`;
  if (d && !d.startsWith('7')) d = `7${d}`;
  return d.slice(0, 11);
}
