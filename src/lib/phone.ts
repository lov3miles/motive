/** Цифры номера, всегда начиная с 7 */
export function phoneDigits(v: string): string {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('8')) d = `7${d.slice(1)}`;
  if (d && !d.startsWith('7')) d = `7${d}`;
  return d.slice(0, 11);
}

/** +7 900 000-00-00 */
export function formatPhone(v: string): string {
  const d = phoneDigits(v);
  if (!d) return '';
  const p = d.slice(1);
  let out = '+7';
  if (p.length) out += ` ${p.slice(0, 3)}`;
  if (p.length > 3) out += ` ${p.slice(3, 6)}`;
  if (p.length > 6) out += `-${p.slice(6, 8)}`;
  if (p.length > 8) out += `-${p.slice(8, 10)}`;
  return out;
}
