// Картинка для превью ссылки (1200×630) и иконка для iPhone. Запуск: node scripts/og.mjs
// Стиль — как у сайта: белый фон, крупный чёрный гротеск, полосы скорости внизу, оранжевая точка.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { minPrice } from '../brand/offer.ts';

const root = new URL('..', import.meta.url).pathname;
const files = `${root}node_modules/@fontsource-variable/inter-tight/files/`;
const b64 = (f) => readFileSync(f).toString('base64');
const cyr = b64(`${files}inter-tight-cyrillic-wght-normal.woff2`);
const lat = b64(`${files}inter-tight-latin-wght-normal.woff2`);
const rub = b64(`${root}src/assets/fonts/inter-tight-ruble-wght-normal.woff2`);
const price = `${minPrice.toLocaleString('ru-RU').replace(/\s/g, '\u00a0')}\u00a0₽`;

const html = `<!doctype html><html><head><style>
@font-face{font-family:I;src:url(data:font/woff2;base64,${lat}) format('woff2');font-weight:100 900}
@font-face{font-family:I;src:url(data:font/woff2;base64,${cyr}) format('woff2');font-weight:100 900;unicode-range:U+0400-045F}
@font-face{font-family:I;src:url(data:font/woff2;base64,${rub}) format('woff2');font-weight:100 900;unicode-range:U+20BD}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#f7f7f5;font-family:I;color:#0a0a0a;position:relative;overflow:hidden}
.logo{position:absolute;left:64px;top:52px;font-size:30px;font-weight:820;letter-spacing:-.04em}
.dot{display:inline-block;width:.22em;height:.22em;border-radius:9px;background:#ff5a1f;margin-left:.06em}
.meta{position:absolute;right:64px;top:62px;font-size:20px;font-weight:500;color:#2b2b2a}
h1{position:absolute;left:64px;top:150px;font-size:86px;line-height:.98;letter-spacing:-.045em;font-weight:820;text-transform:uppercase}
h1 span{color:#85857f}
.st{position:absolute;left:0;right:0;bottom:0;display:grid;gap:8px}
.st i{display:block;background:#0a0a0a}
</style></head><body>
<div class="logo">MOTIVE<i class="dot"></i></div>
<div class="meta">Запуск за неделю · от ${price}</div>
<h1>Сайты и заявки<br>в Telegram<br><span>для автосервисов</span></h1>
<div class="st"><i style="height:1px"></i><i style="height:2px"></i><i style="height:4px"></i><i style="height:7px"></i><i style="height:12px"></i><i style="height:22px"></i></div>
</body></html>`;

const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
const png = await p.screenshot();
await sharp(png).jpeg({ quality: 86 }).toFile(`${root}public/og.jpg`);
await b.close();

const icon = readFileSync(`${root}public/favicon.svg`);
await sharp(icon, { density: 600 }).resize(180, 180).flatten({ background: '#0a0a0a' }).png().toFile(`${root}public/apple-touch-icon.png`);
console.log('ok');
