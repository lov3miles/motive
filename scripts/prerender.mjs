/**
 * Кладёт готовую разметку каждой страницы в dist: текст виден сразу, до скриптов, и поисковик читает его без JavaScript.
 * Запускается в npm run build после двух сборок: обычной (dist) и серверной (node_modules/.tmp/ssr).
 */
import { readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const ssr = new URL('node_modules/.tmp/ssr/', root);
const { render, routes } = await import(new URL('prerender.js', ssr).href);

for (const file of Object.keys(routes)) {
  const url = new URL(`dist/${file}`, root);
  const html = await readFile(url, 'utf8');
  const slot = '<!--app-->';
  if (html.split(slot).length !== 2) throw new Error(`${file}: нет места для разметки (${slot})`);
  const body = render(file);
  if (!body.includes('<h1')) throw new Error(`${file}: страница собралась пустой`);
  await writeFile(url, html.replace(slot, () => body));
  console.log(`${file}  ${(body.length / 1024).toFixed(0)} КБ разметки`);
}
await rm(ssr, { recursive: true });
