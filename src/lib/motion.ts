import { useSyncExternalStore } from 'react';

/**
 * Общая пауза для всего, что движется само: дым, колесо, бегущая строка, ленты сайтов (WCAG 2.2.2).
 * Выбор запоминается. CSS смотрит на html[data-motion="off"], скрипты — на motionPaused().
 */
const KEY = 'motive-motion';
const subs = new Set<() => void>();
let paused = false;

export const motionPaused = () => paused;

export function setMotionPaused(v: boolean) {
  paused = v;
  document.documentElement.dataset.motion = v ? 'off' : 'on';
  try {
    if (v) localStorage.setItem(KEY, 'off');
    else localStorage.removeItem(KEY);
  } catch {
    // Хранилище может быть закрыто (приватный режим): пауза просто не запомнится
  }
  subs.forEach((f) => f());
}

/** Вызывается один раз при запуске страницы, до отрисовки */
export function restoreMotion() {
  try {
    if (localStorage.getItem(KEY) === 'off') setMotionPaused(true);
  } catch {
    // нет доступа к хранилищу — оставляем движение включённым
  }
}

export function onMotionChange(f: () => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}

export const useMotionPaused = () => useSyncExternalStore(onMotionChange, motionPaused, () => false);
