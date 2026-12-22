// Картинки для превью ссылок (1200×630), своя у каждой страницы, и иконки. Запуск: npm run og
// Стиль — как у сайта: белый фон, крупный чёрный гротеск, полосы скорости внизу, оранжевая точка.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';
import { cardsPrice, minPrice, rubText } from '../brand/offer.ts';
import { pages } from '../brand/pages/index.ts';

const root = new URL('..', import.meta.url).pathname;
const files = `${root}node_modules/@fontsource-variable/inter-tight/files/`;
const b64 = (f) => readFileSync(f).toString('base64');
const cyr = b64(`${files}inter-tight-cyrillic-wght-normal.woff2`);
const lat = b64(`${files}inter-tight-latin-wght-normal.woff2`);
const rub = b64(`${root}src/assets/fonts/inter-tight-ruble-wght-normal.woff2`);
const price = rubText(minPrice);

/** Файл → заголовок (последняя строка серая) и подпись справа */
const cards = [
  { file: 'og.jpg', lines: ['Сайты и заявки', 'в\u00a0Telegram', 'для\u00a0автосервисов'], meta: `Запуск за неделю · от ${price}` },
  ...pages.map((p) => ({ file: `og-${p.path}.jpg`, lines: p.h1Lines, meta: p.offer ? `от ${rubText(cardsPrice)} за обе карточки` : 'Работаем по всей России' })),
];

const html = ({ lines, meta }) => `<!doctype html><html><head><style>
@font-face{font-family:I;src:url(data:font/woff2;base64,${lat}) format('woff2');font-weight:100 900}
@font-face{font-family:I;src:url(data:font/woff2;base64,${cyr}) format('woff2');font-weight:100 900;unicode-range:U+0400-045F}
@font-face{font-family:I;src:url(data:font/woff2;base64,${rub}) format('woff2');font-weight:100 900;unicode-range:U+20BD}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#f7f7f5;font-family:I;color:#0a0a0a;position:relative;overflow:hidden}
.logo{position:absolute;left:64px;top:52px;font-size:30px;font-weight:820;letter-spacing:-.04em}
.dot{display:inline-block;width:.22em;height:.22em;border-radius:9px;background:#ff5a1f;margin-left:.06em}
.meta{position:absolute;right:64px;top:62px;font-size:20px;font-weight:500;color:#2b2b2a}
h1{position:absolute;left:64px;top:150px;font-size:86px;line-height:1.02;letter-spacing:-.032em;font-weight:820;text-transform:uppercase}
h1 span{color:#85857f}
.st{position:absolute;left:0;right:0;bottom:0;display:grid;gap:8px}
.st i{display:block;background:#0a0a0a}
</style></head><body>
<div class="logo">MOTIVE<i class="dot"></i></div>
<div class="meta">${meta}</div>
<h1>${lines.map((l, i) => (i === lines.length - 1 ? `<span>${l}</span>` : l)).join('<br>')}</h1>
<div class="st"><i style="height:1px"></i><i style="height:2px"></i><i style="height:4px"></i><i style="height:7px"></i><i style="height:12px"></i><i style="height:22px"></i></div>
</body></html>`;

const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of cards) {
  await p.setContent(html(c), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await sharp(await p.screenshot()).jpeg({ quality: 86 }).toFile(`${root}public/${c.file}`);
}
await b.close();

const icon = readFileSync(`${root}public/favicon.svg`);
const png = (size) => sharp(icon, { density: 600 }).resize(size, size).flatten({ background: '#131313' }).png().toBuffer();
writeFileSync(`${root}public/apple-touch-icon.png`, await png(180));
/** Логотип для Schema.org */
writeFileSync(`${root}public/logo.png`, await png(512));
/** favicon.ico: один PNG 32×32 внутри контейнера ICO */
const small = await sharp(icon, { density: 600 }).resize(32, 32).png().toBuffer();
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(1, 4);
head.writeUInt8(32, 6);
head.writeUInt8(32, 7);
head.writeUInt16LE(1, 10);
head.writeUInt16LE(32, 12);
head.writeUInt32LE(small.length, 14);
head.writeUInt32LE(22, 18);
writeFileSync(`${root}public/favicon.ico`, Buffer.concat([head, small]));
console.log('ok');
