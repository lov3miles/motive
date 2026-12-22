/**
 * Шаг 1. Кадры колеса: node scripts/wheel/render.mjs <папка кэша> [размер] [проходов]
 * Долго (десятки минут на полном качестве), поэтому каждый кадр сохраняется и второй раз не считается.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { openTracer } from './tracer.mjs';
import { tone } from './tone.mjs';

const dir = process.argv[2];
const N = +(process.argv[3] ?? 1600);
const SPP = +(process.argv[4] ?? 160);
mkdirSync(dir, { recursive: true });

const TAU = Math.PI * 2;
export const M = 12; // углов в одной доле 72°: вместе с пятью долями это 60 положений света
const jobs = [];
// Маски: резкие, шума нет
jobs.push(['mask', { mode: 1, unique: 0, caliper: 0, spp: 128 }]);
jobs.push(['mask-cal', { mode: 1, unique: 0, caliper: 1, spokes: 0, spp: 128 }]);
jobs.push(['mask-uni', { mode: 1, unique: 1, caliper: 0, spp: 128, bands: 1 }]);
for (let j = 0; j < M; j++) jobs.push([`a${j}`, { unique: 0, caliper: 0, phi: (TAU / 5) * (j / M), spp: SPP }]);
// Надписи, знак, вентиль: тот же свет и тот же шум, разница с кадром без них чистая
for (let j = 0; j < 6; j++) jobs.push([`u${j}`, { unique: 1, caliper: 0, phi: (TAU * j) / 6, spp: SPP, bands: 1 }]);
// Суппорт без спиц перед ним, но с их тенью — в среднем по повороту
const crop = [0.08, 0.4, 0.44, 0.5].map((v) => Math.round((v * N) / 8) * 8);
for (let j = 0; j < 6; j++) for (const c of [0, 1]) jobs.push([`c${c}-${j}`, { unique: 0, caliper: c, spokes: 0, phi: (TAU / 5) * (j / 6), spp: c ? SPP * 3 : SPP, crop }]);
// Знак на колпачке — вдвое крупнее остального: он мелкий, а прочитать его хочется
const cc = Math.round((N * 0.1) / 4) * 4;
for (let j = 0; j < 6; j++) for (const u of [0, 1]) jobs.push([`k${u}-${j}`, { size: N * 2, unique: u, caliper: 0, phi: (TAU * j) / 6, spp: SPP * 2, crop: [N - cc, N - cc, cc * 2, cc * 2] }]);
// Жар снизу: дополнительный свет
for (let j = 0; j < 6; j++) jobs.push([`h${j}`, { mode: 2, unique: 0, caliper: 0, phi: (TAU / 5) * (j / 6), spp: SPP / 2 }]);
// Готовая картинка целиком: для браузеров без WebGL и страницы без скриптов
jobs.push(['poster', { size: 1000, phi: 0.2, spp: SPP * 4 }]);

const T = await openTracer();
for (const [name, o] of jobs) {
  const f = `${dir}/${name}.bin`;
  if (existsSync(f)) continue;
  const { data, w, h, ms } = await T.render({ size: N, ...o });
  // 16 бит после проявки: RGBA, цвет уже поделён на прозрачность. Жар и маски остаются линейными
  const out = new Uint16Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3];
    for (let c = 0; c < 3; c++) {
      const v = a > 0 ? data[i * 4 + c] / a : 0;
      out[i * 4 + c] = Math.round(65535 * Math.min(1, o.mode === 1 ? v : o.mode === 2 ? v / 4 : tone(v)));
    }
    out[i * 4 + 3] = Math.round(65535 * a);
  }
  writeFileSync(f, out);
  writeFileSync(`${dir}/${name}.json`, JSON.stringify({ w, h, size: o.size ?? N, crop: o.crop, phi: o.phi ?? 0 }));
  console.log(name, `${(ms / 1000).toFixed(1)} с`);
}
await T.close();
