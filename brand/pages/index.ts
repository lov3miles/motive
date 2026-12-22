/**
 * Отдельные страницы под поисковые запросы: собираются в vite.config.ts и scripts/prerender.mjs.
 * Компоненты берут только brand/nav.ts, чтобы тексты всех страниц не грузились на каждой.
 */
import { bot } from './bot.ts';
import { karty } from './karty.ts';
import { reklama } from './reklama.ts';
import { sajt } from './sajt.ts';

export const pages = [reklama, karty, bot, sajt] as const;
