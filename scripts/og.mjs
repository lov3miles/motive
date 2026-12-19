// Картинка для превью ссылки (1200×630) и иконка для iPhone. Запуск: node scripts/og.mjs
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const font = readFileSync(`${root}node_modules/@fontsource-variable/manrope/files/manrope-cyrillic-wght-normal.woff2`).toString('base64');
const fontLat = readFileSync(`${root}node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2`).toString('base64');
const shot = readFileSync(`${root}public/shots/formbrix-hero.jpg`).toString('base64');

const html = `<!doctype html><html><head><style>
@font-face{font-family:M;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:200 800;unicode-range:U+0400-045F}
@font-face{font-family:M;src:url(data:font/woff2;base64,${fontLat}) format('woff2');font-weight:200 800}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#f3f1ec;font-family:M;color:#131313;position:relative;overflow:hidden}
.logo{position:absolute;left:64px;top:56px;font-size:30px;font-weight:720;letter-spacing:-.03em}
.logo i{display:inline-block;width:9px;height:9px;border-radius:9px;background:#ff5a1f;margin-left:3px}
h1{position:absolute;left:64px;top:170px;width:560px;font-size:64px;line-height:1;letter-spacing:-.045em;font-weight:620}
p{position:absolute;left:64px;bottom:60px;font-size:24px;color:#3a3935;letter-spacing:-.01em}
.b{position:absolute;left:660px;top:120px;width:700px;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px rgba(19,19,19,.08),0 40px 70px -30px rgba(19,19,19,.45)}
.bar{height:30px;background:#f7f6f3;border-bottom:1px solid rgba(19,19,19,.1)}
.b img{display:block;width:100%}
</style></head><body>
<div class="logo">MOTIVE<i></i></div>
<h1>Сайты и Telegram&#8209;боты для автосервисов</h1>
<p>Запуск за неделю · от 19 999 ₽</p>
<div class="b"><div class="bar"></div><img src="data:image/jpeg;base64,${shot}"></div>
</body></html>`;

const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
const png = await p.screenshot();
await sharp(png).jpeg({ quality: 86 }).toFile(`${root}public/og.jpg`);
await b.close();

const icon = readFileSync(`${root}public/favicon.svg`);
await sharp(icon, { density: 600 }).resize(180, 180).flatten({ background: '#131313' }).png().toFile(`${root}public/apple-touch-icon.png`);
console.log('ok');
