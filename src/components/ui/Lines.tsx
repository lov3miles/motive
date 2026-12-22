import type { CSSProperties, ReactNode } from 'react';
import { useReveal } from '../../lib/reveal';

export const index = (i: number) => ({ '--i': i }) as CSSProperties;

/** Оранжевая точка в конце крупного заголовка */
export const Dot = () => <span className="ml-[0.06em] inline-block h-[0.16em] w-[0.16em] rounded-full bg-accent align-baseline" aria-hidden="true" />;

/**
 * Строки крупного заголовка выезжают из-под маски снизу.
 * onLoad — сразу при открытии страницы (чистый CSS, без ожидания скриптов), иначе по прокрутке.
 */
export function Lines({ lines, onLoad = false }: { lines: readonly ReactNode[]; onLoad?: boolean }) {
  const ref = useReveal<HTMLSpanElement>();
  return (
    <span ref={onLoad ? undefined : ref} className={`block ${onLoad ? 'lines-load' : 'lines'}`}>
      {lines
        .map((l, i) => (
          <span key={i} className="line-mask" style={index(i)}>
            <span>{l}</span>
          </span>
        ))
        // Пробел между строками: иначе слова склеиваются для поиска и скринридера
        .flatMap((el, i) => (i ? [' ', el] : [el]))}
    </span>
  );
}

/** Маленькая подпись секции: (02) Работы */
export function Kicker({ n, children, dark = false }: { n: string; children: ReactNode; dark?: boolean }) {
  return (
    <p className={`mono flex items-center gap-3 ${dark ? 'text-white/60' : 'text-muted'}`}>
      <span className="dot" aria-hidden="true" />
      <span>({n})</span>
      <span className={dark ? 'text-white' : 'text-ink'}>{children}</span>
    </p>
  );
}
