/** Общее для сборки: чтение кадров, выборка с интерполяцией, разложение на главные составляющие */
import { readFileSync } from 'node:fs';

export function load(dir, name) {
  const meta = JSON.parse(readFileSync(`${dir}/${name}.json`, 'utf8'));
  const b = readFileSync(`${dir}/${name}.bin`);
  return { ...meta, px: new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) };
}

/** Выборка канала в координатах полного кадра (центр пикселя — x+0.5) */
export function pick(im, x, y, c) {
  const [ox, oy] = im.crop ?? [0, 0];
  const fx = Math.min(im.w - 1.001, Math.max(0, x - ox - 0.5));
  const fy = Math.min(im.h - 1.001, Math.max(0, y - oy - 0.5));
  const x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0;
  const i = (y0 * im.w + x0) * 4 + c, r = im.w * 4;
  return ((im.px[i] * (1 - u) + im.px[i + 4] * u) * (1 - v) + (im.px[i + r] * (1 - u) + im.px[i + r + 4] * u) * v) / 65535;
}

/** Собственные векторы симметричной матрицы, метод Якоби. По убыванию */
export function eigen(A) {
  const n = A.length;
  const a = A.map((r) => Float64Array.from(r));
  const V = Array.from({ length: n }, (_, i) => Float64Array.from({ length: n }, (_, j) => +(i === j)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const g = a[p][q];
      off += g * g;
      if (Math.abs(g) < 1e-14) continue;
      const th = (a[q][q] - a[p][p]) / (2 * g);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y; }
    }
    if (off < 1e-20) break;
  }
  return Array.from({ length: n }, (_, i) => ({ value: a[i][i], vec: Float64Array.from({ length: n }, (_, k) => V[k][i]) })).sort((x, y) => y.value - x.value);
}

/**
 * Убирает остаток шума, не размывая кромок: точку усредняем с похожими рядом.
 * Сравниваем не точки, а пятна 3 × 3 — иначе сам шум принимается за деталь. k — насколько разными могут быть пятна
 */
export function denoise(src, w, h, k, R = 4) {
  const out = new Float32Array(src.length);
  const at = (x, y) => (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sum = [0, 0, 0];
    let ws = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      let d = 0;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
        const a = at(x + u, y + v), b = at(x + dx + u, y + dy + v);
        for (let c = 0; c < 3; c++) d += (src[a + c] - src[b + c]) ** 2 / 27;
      }
      const g = Math.exp(-(dx * dx + dy * dy) / 14 - d / k), q = at(x + dx, y + dy);
      ws += g;
      for (let c = 0; c < 3; c++) sum[c] += g * src[q + c];
    }
    for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = sum[c] / ws;
  }
  return out;
}
