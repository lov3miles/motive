// Снимает экраны наших работ с живых сайтов и сохраняет в public/shots (AVIF + WebP).
// Запуск: npm run shots   (нужен установленный Google Chrome)
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = new URL('../public/shots/', import.meta.url).pathname;

/** key: имя файла; url; anchor: id секции или 'top'; device: desktop | mobile */
const jobs = [
  { key: 'formbrix-hero', url: 'https://formbrix.ru/', anchor: 'top', device: 'desktop' },
  { key: 'formbrix-car', url: 'https://formbrix.ru/', anchor: 'car', device: 'desktop' },
  { key: 'formbrix-booking', url: 'https://formbrix.ru/', anchor: 'booking', device: 'desktop' },
  { key: 'formbrix-m-hero', url: 'https://formbrix.ru/', anchor: 'top', device: 'mobile' },
  { key: 'formbrix-m-booking', url: 'https://formbrix.ru/', anchor: 'booking', device: 'mobile' },
  { key: 'paint-hero', url: 'https://lov3miles.github.io/paintshop/', anchor: 'top', device: 'desktop' },
  { key: 'paint-studio', url: 'https://lov3miles.github.io/paintshop/', anchor: 'studio', device: 'desktop' },
  { key: 'paint-booking', url: 'https://lov3miles.github.io/paintshop/', anchor: 'booking', device: 'desktop' },
  { key: 'paint-m-hero', url: 'https://lov3miles.github.io/paintshop/', anchor: 'top', device: 'mobile' },
  { key: 'paint-m-studio', url: 'https://lov3miles.github.io/paintshop/', anchor: 'studio', device: 'mobile' },
  // Длинные ленты для «живой» прокрутки внутри рамок: screens — сколько экранов сверху
  { key: 'formbrix-long', url: 'https://formbrix.ru/', anchor: 'top', device: 'desktop', screens: 4 },
  { key: 'paint-long', url: 'https://lov3miles.github.io/paintshop/', anchor: 'top', device: 'desktop', screens: 4 },
  { key: 'formbrix-m-long', url: 'https://formbrix.ru/', anchor: 'top', device: 'mobile', screens: 4 },
  { key: 'paint-m-long', url: 'https://lov3miles.github.io/paintshop/', anchor: 'top', device: 'mobile', screens: 4 },
];

const only = process.argv[2];
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME });
try {
  for (const job of jobs) {
    if (only && !job.key.startsWith(only)) continue;
    const mobile = job.device === 'mobile';
    const ctx = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();
    await page.goto(job.url, { waitUntil: 'networkidle' });
    if (job.anchor !== 'top') {
      await page.evaluate((id) => {
        const el = document.getElementById(id);
        if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY);
      }, job.anchor);
    }
    await page.waitForTimeout(1800);
    let png;
    if (job.screens) {
      // Прокручиваем всю страницу, чтобы сработали появления, и снимаем ленту
      const vh = mobile ? 844 : 900;
      for (let y = 0; y < vh * job.screens; y += 300) {
        await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
        await page.waitForTimeout(120);
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(900);
      png = await page.screenshot({ type: 'png', fullPage: true, clip: { x: 0, y: 0, width: mobile ? 390 : 1440, height: vh * job.screens } });
    } else {
      png = await page.screenshot({ type: 'png' });
    }
    const w = job.screens ? (mobile ? 600 : 1200) : mobile ? 780 : 1600;
    const img = sharp(png).resize({ width: w });
    await img.clone().avif({ quality: 58 }).toFile(`${OUT}${job.key}.avif`);
    await img.clone().webp({ quality: 80 }).toFile(`${OUT}${job.key}.webp`);
    await img.clone().jpeg({ quality: 70 }).toFile(`${OUT}${job.key}.jpg`);
    console.log('ok', job.key);
    await ctx.close();
  }
} finally {
  await browser.close();
}
