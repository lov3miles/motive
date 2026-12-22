/**
 * Шаг 2. Кадры → один атлас и таблица: node scripts/wheel/pack.mjs <папка кэша>
 *
 * Снимок колеса раскладывается так, чтобы при вращении свет оставался на месте, как в жизни:
 *   кадр(φ) = S(r, угол на экране)            — среднее по обороту: блики обода, шины, бочки. Стоит на месте
 *           + D0 + Σ Dk · wk(φ)               — что меняет узор спиц, отверстий и шашек: главные составляющие (SVD)
 * Узор повторяется пять раз, поэтому Dk хранятся только для одной доли 72°, а свет для остальных долей берётся со сдвигом φ.
 * Надписи, знак и вентиль повторов не имеют: у них свои маленькие плитки с простым ходом по косинусу и синусу.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { denoise, eigen, load, pick } from './lib.mjs';

const dir = process.argv[2];
const Q = +(process.argv[3] ?? 55), QS = +(process.argv[4] ?? 55);
const root = fileURLToPath(new URL('../../', import.meta.url));
const TAU = Math.PI * 2, M = 12, PH = M * 5;
const KR = 5, KT = 3;            // составляющих у диска и у шины
const G = 16;                    // поля плиток, чтобы соседи не просачивались при уменьшении
const RANGE = 0.5;               // размах разностей в атласе: 0,5 ± 0,5
const RIM = 0.775, TY0 = 0.75;   // границы зон в долях полукадра

const A = Array.from({ length: M }, (_, j) => load(dir, `a${j}`));
const N = A[0].w, R = N / 2;
const lum = (im, x, y) => 0.3 * pick(im, x, y, 0) + 0.55 * pick(im, x, y, 1) + 0.15 * pick(im, x, y, 2);
const at = (r, th) => [R + r * Math.cos(th), R - r * Math.sin(th)];

// ---------- среднее по обороту ----------
const NT = 360, NK = 24;
const lowpass = (row) => {
  const out = new Float32Array(NT);
  for (let k = 0; k <= NK; k++) {
    let c = 0, s = 0;
    for (let t = 0; t < NT; t++) { c += row[t] * Math.cos((TAU * k * t) / NT); s += row[t] * Math.sin((TAU * k * t) / NT); }
    const g = (k ? 2 : 1) / NT * (0.5 + 0.5 * Math.cos((Math.PI * k) / (NK + 1)));
    for (let t = 0; t < NT; t++) out[t] += g * (c * Math.cos((TAU * k * t) / NT) + s * Math.sin((TAU * k * t) / NT));
  }
  return out;
};
const polar = (ims, get) => {
  const S = [];
  for (let i = 0; i < R; i++) {
    const row = new Float32Array(NT);
    for (let t = 0; t < NT; t++) for (const im of ims) row[t] += get(im, ...at(i + 0.5, (t / NT) * TAU)) / ims.length;
    S.push(lowpass(row));
  }
  return (r, th) => {
    const f = Math.max(0, Math.min(R - 1.001, r - 0.5)), i = f | 0, u = f - i;
    const t = ((((th / TAU) % 1) + 1) % 1) * NT, a = (t | 0) % NT, b = (a + 1) % NT, v = t - (t | 0);
    return (S[i][a] * (1 - v) + S[i][b] * v) * (1 - u) + (S[i + 1][a] * (1 - v) + S[i + 1][b] * v) * u;
  };
};
const S = [0, 1, 2].map((c) => polar(A, (im, x, y) => pick(im, x, y, c)));
const Sl = (r, th) => 0.3 * S[0](r, th) + 0.55 * S[1](r, th) + 0.15 * S[2](r, th);
const H = polar(Array.from({ length: 6 }, (_, j) => load(dir, `h${j}`)), lum);
console.log('среднее готово');

// ---------- остаток на одной доле ----------
/** Ряд значений остатка в точке доли при всех 60 положениях света */
const series = (r, th) => {
  const v = new Float64Array(PH);
  for (let j = 0; j < M; j++) for (let s = 0; s < 5; s++) {
    const ts = th + (TAU / 5) * (j / M + s);
    v[j + s * M] = lum(A[j], ...at(r, ts)) - Sl(r, ts);
  }
  return v;
};
const basis = (r0, r1, K) => {
  const C = Array.from({ length: PH }, () => new Float64Array(PH));
  let n = 0, tot = 0, dc = 0;
  const st = N / 420;
  for (let y = -r1 * 0.6; y < r1 * 0.6; y += st) for (let x = 0; x < r1; x += st) {
    const r = Math.hypot(x, y), th = Math.atan2(y, x);
    if (r < r0 || r > r1 || Math.abs(th) > TAU / 10) continue;
    const v = series(r, th);
    let m = 0;
    for (const q of v) { m += q / PH; tot += q * q; }
    dc += m * m * PH;
    n += PH;
    for (let i = 0; i < PH; i++) for (let k = i; k < PH; k++) C[i][k] += (v[i] - m) * (v[k] - m);
  }
  for (let i = 0; i < PH; i++) for (let k = 0; k < i; k++) C[i][k] = C[k][i];
  const e = eigen(C);
  let rest = tot - dc;
  console.log('  без составляющих', Math.sqrt(rest / n).toFixed(4), '→', e.slice(0, 9).map((q) => Math.sqrt(Math.max(0, (rest -= q.value)) / n).toFixed(4)).join(' '));
  // вес каждой составляющей: гладкая функция поворота, храним её гармониками
  return e.slice(0, K).map(({ vec }) => {
    const HN = 9, h = [];
    for (let k = 0; k <= HN; k++) {
      let c = 0, s = 0;
      for (let i = 0; i < PH; i++) { c += vec[i] * Math.cos((TAU * k * i) / PH); s += vec[i] * Math.sin((TAU * k * i) / PH); }
      h.push([(c * (k ? 2 : 1)) / PH, (s * 2) / PH]);
    }
    const w = (ph) => h.reduce((q, [c, s], k) => q + c * Math.cos(k * ph) + s * Math.sin(k * ph), 0);
    let mx = 0;
    for (let i = 0; i < 360; i++) mx = Math.max(mx, Math.abs(w((i / 360) * TAU)));
    return { vec, mx, h: h.map(([c, s]) => [c / mx, s / mx]) };
  });
};
const comps = (B, r, th) => {
  const v = series(r, th);
  let m = 0;
  for (const q of v) m += q / PH;
  return [m, ...B.map((b) => { let c = 0; for (let i = 0; i < PH; i++) c += v[i] * b.vec[i]; return c * b.mx; })];
};
const Brim = basis(0, RIM * R, KR), Bty = basis(TY0 * R, 0.978 * R, KT);

// ---------- атлас ----------
const W = 2560;
const tiles = {};
let sx = 0, sy = 0, sh = 0;
const place = (name, w, h) => {
  const tw = Math.ceil((w + 2 * G) / 4) * 4, th = Math.ceil((h + 2 * G) / 4) * 4;
  if (sx + tw > W) { sx = 0; sy += sh; sh = 0; }
  tiles[name] = { x: sx + G, y: sy + G, w, h, tw, th };
  sx += tw;
  sh = Math.max(sh, th);
};
const rw = Math.round(RIM * R), rh = Math.round(2 * RIM * R * Math.sin(TAU / 10)) + 2;
for (let k = 0; k <= KR; k++) place(`rim${k}`, rw, rh);
place('mask', rw, rh);
// в остаток полки рядом с маской — мелочь
const SW = 128, SHh = Math.min(704, rh);
place('S', SW, SHh);
place('H', 64, SHh);
const calBox = (() => {
  const m = load(dir, 'mask-cal');
  let x0 = N, x1 = 0, y0 = N, y1 = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m.px[(y * N + x) * 4 + 2] > 6000) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const p = Math.round(N * 0.022);
  return [x0 - p, y0 - p, x1 - x0 + 2 * p, y1 - y0 + 2 * p].map((v) => Math.round(v / 2) * 2);
})();
place('cal', calBox[2], calBox[3]);
const ty = { w: 804, h: Math.round((1 - TY0) * R) };
for (let k = 0; k <= KT; k++) place(`ty${k}`, ty.w, ty.h);
place('tyA', ty.w, ty.h);
place('calA', calBox[2], calBox[3]);
// надпись: половина окружности
const LB = [0.853, 0.927], let_ = { w: Math.round(Math.PI * 0.89 * R * 0.86), h: Math.round((LB[1] - LB[0]) * R) };
for (let k = 0; k < 3; k++) place(`let${k}`, let_.w, let_.h);
const capR = 0.088 * R;
for (let k = 0; k < 3; k++) place(`cap${k}`, Math.round(capR * 4), Math.round(capR * 4)); // вдвое плотнее остального
const vAng = TAU / 10, vR = 0.661 * R, vS = 0.05 * R;
for (let k = 0; k < 3; k++) place(`val${k}`, Math.round(vS * 2), Math.round(vS * 2));
const Hh = Math.ceil((sy + sh) / 8) * 8;
const atlas = new Float32Array(W * Hh * 3).fill(0.5);
const fill = (name, f) => {
  const t = tiles[name];
  for (let y = -G; y < t.th - G; y++) for (let x = -G; x < t.tw - G; x++) {
    const v = f(x + 0.5, y + 0.5, t);
    const i = ((t.y + y) * W + t.x + x) * 3;
    if (typeof v === 'number') atlas[i] = atlas[i + 1] = atlas[i + 2] = v;
    else for (let c = 0; c < 3; c++) atlas[i + c] = v[c];
  }
};
const enc = (v) => 0.5 + v / (2 * RANGE);

// доля диска: x — вдоль оси пары спиц. За краем доли тянем последнее значение, чтобы не было резкой границы
const wedge = (x, y) => {
  const yy = rh / 2 - y;
  const r = Math.min(Math.hypot(Math.max(x, 0.001), yy), RIM * R + G);
  const lim = TAU / 10 + Math.min(0.5, (G * 0.8) / Math.max(r, 1));
  return [r, Math.max(-lim, Math.min(lim, Math.atan2(yy, Math.max(x, 0.001))))];
};
{
  const cache = new Float32Array(tiles.rim0.tw * tiles.rim0.th * (KR + 1));
  const t = tiles.rim0;
  for (let y = 0; y < t.th; y++) for (let x = 0; x < t.tw; x++) cache.set(comps(Brim, ...wedge(x - G + 0.5, y - G + 0.5)), (y * t.tw + x) * (KR + 1));
  for (let k = 0; k <= KR; k++) fill(`rim${k}`, (x, y) => enc(cache[(Math.floor(y + G) * t.tw + Math.floor(x + G)) * (KR + 1) + k]));
}
const mask = load(dir, 'mask');
fill('mask', (x, y) => pick(mask, ...at(...wedge(x, y)), 0));
fill('S', (x, y, t) => S.map((s) => s(Math.max(0.5, (y / t.h) * R), (x / t.w) * TAU)));
fill('H', (x, y, t) => Math.sqrt(Math.max(0, H(Math.max(0.5, (y / t.h) * R), (x / t.w) * TAU))));
{
  const pos = (x, y, t) => [TY0 * R + (y / t.h) * (1 - TY0) * R, ((x / t.w) - 0.5) * (TAU / 5)];
  const t = tiles.ty0;
  const cache = new Float32Array(t.tw * t.th * (KT + 1));
  for (let y = 0; y < t.th; y++) for (let x = 0; x < t.tw; x++) {
    const [r, th] = pos(x - G + 0.5, y - G + 0.5, t);
    cache.set(comps(Bty, Math.min(r, 0.979 * R), th), (y * t.tw + x) * (KT + 1));
  }
  for (let k = 0; k <= KT; k++) fill(`ty${k}`, (x, y) => enc(cache[(Math.floor(y + G) * t.tw + Math.floor(x + G)) * (KT + 1) + k]));
  fill('tyA', (x, y, q) => { const [r, th] = pos(x, y, q); return r > R - 1 ? 0 : pick(mask, ...at(r, th), 3); });
}
// ---------- суппорт ----------
{
  const c0 = Array.from({ length: 6 }, (_, j) => load(dir, `c0-${j}`)), c1 = Array.from({ length: 6 }, (_, j) => load(dir, `c1-${j}`));
  const mc = load(dir, 'mask-cal');
  const [bx, by, bw, bh] = calBox;
  const pad = G + 24, w = bw + pad * 2, h = bh + pad * 2;
  const al = new Float32Array(w * h), I0 = new Float32Array(w * h * 3), I1 = new Float32Array(w * h * 3), sd = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = bx - pad + x + 0.5, Y = by - pad + y + 0.5, i = y * w + x;
    al[i] = pick(mc, X, Y, 2);
    for (let c = 0; c < 3; c++) for (let j = 0; j < 6; j++) { I0[i * 3 + c] += pick(c0[j], X, Y, c) / 6; I1[i * 3 + c] += pick(c1[j], X, Y, c) / 6; }
  }
  // тень суппорта на диске: отношение яркостей рядом с ним, сглаженное
  const RAD = 7;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let a = 0, b = 0;
    for (let dy = -RAD; dy <= RAD; dy++) for (let dx = -RAD; dx <= RAD; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const i = yy * w + xx, k = al[i] < 0.02 ? Math.exp(-(dx * dx + dy * dy) / 24) : 0;
      a += k * I0[i * 3 + 1]; b += k * I1[i * 3 + 1];
    }
    sd[y * w + x] = a > 0 ? Math.max(0, Math.min(0.9, 1 - b / a)) : 0;
  }
  // краска гладкая, остаток шума — нет
  I1.set(denoise(I1, w, h, 0.0011));
  const edge = (x, y) => Math.max(0, Math.min(1, Math.min(x, y, bw - x, bh - y) / (N * 0.012)));
  const get = (x, y) => {
    const xi = Math.max(0, Math.min(w - 1, Math.floor(x + pad))), yi = Math.max(0, Math.min(h - 1, Math.floor(y + pad))), i = yi * w + xi;
    const e = edge(x, y), Al = Math.min(1, al[i] + (1 - al[i]) * sd[i]) * e;
    return [Al, [0, 1, 2].map((c) => (al[i] > 0.02 ? Math.max(0, I1[i * 3 + c] - (1 - al[i]) * (1 - sd[i]) * I0[i * 3 + c]) * e : 0))];
  };
  fill('cal', (x, y) => get(x, y)[1]);
  fill('calA', (x, y) => get(x, y)[0]);
}
// ---------- надписи, знак, вентиль ----------
{
  const U = Array.from({ length: 6 }, (_, j) => load(dir, `u${j}`));
  const base = [0, 1, 2, 3, 4, 5].map((j) => A[(j * 10) % M]); // 60°·j без целых пятых оборота
  const fit = (pts) => {
    // среднее + косинус + синус по углам, равномерно закрывающим круг
    let a = 0, c = 0, s = 0;
    for (const [d, ph] of pts) { a += d / pts.length; c += (2 * d * Math.cos(ph)) / pts.length; s += (2 * d * Math.sin(ph)) / pts.length; }
    return [a, c, s];
  };
  const delta = (j, r, th) => { const p = at(r, th + (TAU * j) / 6); return pick(U[j], ...p, 3) < 0.99 ? 0 : lum(U[j], ...p) - lum(base[j], ...p); };
  const soft = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - 0.004);
  const keep = (name, n, f) => { for (let k = 0; k < n; k++) fill(`${name}${k}`, (x, y, t) => enc(soft(f(x, y, t)[k]))); };
  keep('let', 3, (x, y, t) => {
    const r = (LB[0] + (y / t.h) * (LB[1] - LB[0])) * R, th = (x / t.w) * Math.PI;
    const p = [];
    for (let j = 0; j < 6; j++) for (const o of [0, 1]) p.push([delta(j, r, th + o * Math.PI), (TAU * j) / 6 + o * Math.PI]);
    return fit(p);
  });
  // к краю плитки разница сходит на нет: соседние детали в неё не попадают
  const local = (cx, cy) => (x, y, t) => {
    const X = cx + x - t.w / 2, Y = cy + t.h / 2 - y, r = Math.hypot(X, Y), th = Math.atan2(Y, X);
    if (Math.hypot(x - t.w / 2, y - t.h / 2) > t.w * 0.47) return [0, 0, 0];
    return fit([0, 1, 2, 3, 4, 5].map((j) => [delta(j, r, th), (TAU * j) / 6]));
  };
  const K = [0, 1].map((u) => Array.from({ length: 6 }, (_, j) => load(dir, `k${u}-${j}`)));
  keep('cap', 3, (x, y, t) => {
    const X = x - t.w / 2, Y = t.h / 2 - y, r = Math.hypot(X, Y), th = Math.atan2(Y, X);
    if (r > t.w * 0.48) return [0, 0, 0];
    return fit([0, 1, 2, 3, 4, 5].map((j) => {
      const q = th + (TAU * j) / 6, p = [N + r * Math.cos(q), N - r * Math.sin(q)];
      return [lum(K[1][j], ...p) - lum(K[0][j], ...p), (TAU * j) / 6];
    }));
  });
  keep('val', 3, local(vR * Math.cos(vAng), vR * Math.sin(vAng)));
}

// ---------- запись ----------
const px = Buffer.alloc(W * Hh * 3);
for (let i = 0; i < px.length; i++) px[i] = Math.max(0, Math.min(255, Math.round(atlas[i] * 255)));
const out = `${root}src/assets/wheel`;
mkdirSync(out, { recursive: true });
const big = sharp(px, { raw: { width: W, height: Hh, channels: 3 } });
await big.clone().png().toFile(`${dir}/atlas.png`);
const l = await big.clone().avif({ quality: Q, effort: 7, chromaSubsampling: '4:2:0' }).toFile(`${out}/wheel-l.avif`);
const s = await big.clone().resize(W / 2, Hh / 2, { kernel: 'mitchell' }).avif({ quality: QS, effort: 7, chromaSubsampling: '4:2:0' }).toFile(`${out}/wheel-s.avif`);
console.log('атлас', W, Hh, 'большой', (l.size / 1024).toFixed(1), 'КБ, малый', (s.size / 1024).toFixed(1), 'КБ');

const poster = load(dir, 'poster');
const rgba = Buffer.alloc(poster.w * poster.h * 4);
const flatRgb = new Float32Array(poster.w * poster.h * 3);
for (let i = 0; i < flatRgb.length; i++) flatRgb[i] = poster.px[((i / 3) | 0) * 4 + (i % 3)] / 65535;
const calm = denoise(flatRgb, poster.w, poster.h, 0.0016);
for (let i = 0; i < rgba.length; i++) rgba[i] = i % 4 === 3 ? poster.px[i] >> 8 : Math.round(Math.min(1, calm[((i / 4) | 0) * 3 + (i % 4)]) * 255);
const pim = sharp(rgba, { raw: { width: poster.w, height: poster.h, channels: 4 } }).resize(880, 880);
const pa = await pim.clone().avif({ quality: 52, effort: 7 }).toFile(`${out}/wheel.avif`);
const pw = await pim.clone().webp({ quality: 74, alphaQuality: 80 }).toFile(`${out}/wheel.webp`);
console.log('картинка avif', (pa.size / 1024).toFixed(1), 'webp', (pw.size / 1024).toFixed(1));

const n4 = (v) => +v.toFixed(5);
const rect = (t) => [n4(t.x / W), n4(t.y / Hh), n4(t.w / W), n4(t.h / Hh)];
const flat = (B) => B.flatMap((b) => b.h.flat().map((v) => +v.toFixed(3)));
writeFileSync(`${root}src/components/hero/wheelData.ts`, `// Собрано scripts/wheel/pack.mjs, руками не править
/** Плитки атласа: x, y, ширина, высота в долях */
export const TILES = ${JSON.stringify(Object.fromEntries(Object.entries(tiles).map(([k, t]) => [k, rect(t)])))} as const;
/** Полукадр большого атласа в точках, границы зон и мест в долях полукадра */
export const GEO = ${JSON.stringify({ R, rim: RIM, rh: n4(rh / R), ty: TY0, let: LB, cap: capR / R, val: [n4((vR * Math.cos(vAng)) / R), n4((vR * Math.sin(vAng)) / R), vS / R], cal: [n4((calBox[0] - R) / R), n4((calBox[1] - R) / R), n4(calBox[2] / R), n4(calBox[3] / R)] })};
/** Веса составляющих: гармоники поворота [cos, sin] × 10 */
export const RIM_W = ${JSON.stringify(flat(Brim))};
export const TY_W = ${JSON.stringify(flat(Bty))};
`);
