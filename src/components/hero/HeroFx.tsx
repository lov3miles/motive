import { useEffect, useRef, type RefObject } from 'react';
import { motionPaused, onMotionChange } from '../../lib/motion';

/**
 * Дым от шины + вращение диска.
 *
 * Колесо буксует и несётся вперёд, позади остаётся объёмный шлейф дыма. Он выходит из пятна
 * контакта шины, уходит влево по низу экрана, поднимается по левому краю и закручивается
 * вверху обратно вправо, к шапке.
 *
 * Как устроено:
 * 1. На процессоре строим осевую линию шлейфа и «карту пути»: для каждой точки экрана —
 *    насколько далеко она по шлейфу (s, 0…1) и насколько в сторону от оси (n, px).
 * 2. Шейдер рисует дым в этих координатах: шум с искажением (domain warping) течёт вдоль пути,
 *    клубы растут к хвосту и тают. Светотень — по разнице плотности в сторону света, поэтому
 *    дым выглядит объёмным, а не плоским пятном.
 * 3. У шины дым подсвечен оранжевым жаром, поверх — искры на отдельном 2D-холсте.
 *
 * Над текстом дым бледнеет. При прокрутке диск раскручивается, дым гуще и быстрее, летят искры.
 * Вне экрана и на паузе всё стоит; при «уменьшить движение» — один неподвижный кадр.
 * Запускается после первой отрисовки страницы, чтобы не задерживать текст. На слабой видеокарте
 * сначала падает разрешение дыма, потом он замирает. В режиме экономии трафика дыма нет.
 */

type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const MAX_GUARDS = 6;

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

// Шум симплекса 3D (классическая реализация Ashima Arts / Stefan Gustavson, MIT).
const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uMap;      // r = s (0…1 вдоль шлейфа), g = n (px от оси)
uniform vec2  uRes;          // размер в css px
uniform float uTime;
uniform float uFlow;         // сдвиг дыма вдоль пути, px
uniform float uLen;          // длина пути, px
uniform float uBoost;        // 0…1 от скорости прокрутки
uniform float uW0;           // полуширина шлейфа у шины, px
uniform float uW1;           // полуширина у хвоста, px
uniform float uScale;        // размер клуба, px
uniform int   uOct;
uniform vec4  uGuard[${MAX_GUARDS}];
uniform int   uGuardN;

vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
  vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0 / 7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm(vec3 p) {
  float a = 0.5, f = 0.0;
  for (int i = 0; i < 6; i++) {
    if (i >= uOct) break;
    f += a * snoise(p);
    p = p * 2.03 + vec3(1.7, -2.3, 0.9);
    a *= 0.5;
  }
  return f * 0.5 + 0.5;
}

// плотность дыма в точке экрана (px)
float density(vec2 px, out float sOut, out float bodyOut) {
  vec2 m = texture(uMap, px / uRes).rg;
  float s = m.r, n = m.g;
  sOut = s; bodyOut = 0.0;
  float w = mix(uW0, uW1, pow(s, 0.7)) * (1.0 + 0.22 * uBoost);
  if (abs(n) > w * 2.0 || s <= 0.0) return 0.0;

  // координаты в пространстве шлейфа: x — вдоль пути (течёт), y — поперёк.
  // к хвосту клубы крупнее
  float grow = mix(0.55, 1.7, s);
  vec2 q = vec2(s * uLen - uFlow, n) / (uScale * grow);
  vec3 p = vec3(q, uTime * 0.11 + s * 2.0);

  // искажение координат: шум внутри шума даёт завитки и рваные края
  vec3 o = vec3(fbm(p), fbm(p + vec3(5.2, 1.3, 2.8)), 0.0) - 0.5;
  vec3 p2 = p + vec3(o.xy * 1.3, 0.0);
  float f = fbm(p2 + vec3(1.7, 9.2, 0.0));

  // рваный край шлейфа
  float edge = abs(n + (f - 0.5) * w * 1.5 + o.y * w * 0.6) / w;
  float body = 1.0 - smoothstep(0.25, 1.05, edge);
  bodyOut = body;
  float d = body * smoothstep(0.22, 0.9, f * 0.85 + body * 0.4);

  // у шины плотный, дальше тает; хвост растворяется
  d *= smoothstep(0.0, 0.05, s) * (1.0 - smoothstep(0.66, 1.0, s));
  d *= mix(1.05, 0.64, s);
  return d;
}

float guardAt(vec2 px) {
  float g = 1.0;
  for (int i = 0; i < ${MAX_GUARDS}; i++) {
    if (i >= uGuardN) break;
    vec4 r = uGuard[i];
    vec2 dd = max(max(r.xy - px, px - r.zw), 0.0);
    g = min(g, mix(0.26, 1.0, smoothstep(0.0, 70.0, length(dd))));
  }
  return g;
}

void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  float s, body, s2, b2;
  float d = density(px, s, body);
  if (d < 0.003) { outColor = vec4(0.0); return; }

  // светотень: свет сверху слева. Если к свету плотность растёт — мы в тени клуба
  vec2 L = normalize(vec2(-0.55, -1.0));
  float dl = density(px + L * 14.0, s2, b2);
  float lit = clamp(0.58 + (d - dl) * 2.1, 0.0, 1.0);
  lit = lit * lit * (3.0 - 2.0 * lit);

  vec3 hi = vec3(0.995, 0.993, 0.99);
  vec3 lo = vec3(0.40, 0.40, 0.41);
  vec3 col = mix(lo, hi, lit);
  // глубина: плотные места темнее
  col *= mix(1.0, 0.78, smoothstep(0.35, 0.95, d));

  // жар у шины
  float heat = (1.0 - smoothstep(0.03, 0.13, s)) * body * smoothstep(0.08, 0.45, d);
  col = mix(col, vec3(1.0, 0.42, 0.16), heat * 0.7);

  float a = clamp(d * 0.92, 0.0, 0.92) * guardAt(px);
  
  outColor = vec4(col * a, a);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(sh));
    return null;
  }
  return sh;
}

/** Дым стоит заметной работы видеокарты: при включённой экономии трафика и заряда его не рисуем */
const saveData = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

function startFx(root: HTMLElement, cg: HTMLCanvasElement, cv: HTMLCanvasElement): () => void {
  const ctx = cv.getContext('2d')!;
  const spins = [...root.querySelectorAll<HTMLElement>('[data-spin]')];
  // Внешний блок колеса: у него нет анимации появления, поэтому место шины известно сразу и точно
  const wheelEl = root.querySelector<HTMLElement>('[data-wheel]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- WebGL ----------
  const gl = saveData() ? null : cg.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true });
  let prog: WebGLProgram | null = null;
  let tex: WebGLTexture | null = null;
  let buf: WebGLBuffer | null = null;
  const U: Record<string, WebGLUniformLocation | null> = {};
  const initGL = () => {
    if (!gl) return;
    prog = null;
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (vs && fs) {
      prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); prog = null; }
    }
    if (prog) {
      gl.useProgram(prog);
      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const n of ['uMap', 'uRes', 'uTime', 'uFlow', 'uLen', 'uBoost', 'uW0', 'uW1', 'uScale', 'uOct', 'uGuard', 'uGuardN']) U[n] = gl.getUniformLocation(prog, n);
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(U.uMap, 0);
    }
  };
  initGL();
  // Видеокарта может сбросить контекст (часто на телефонах): ждём восстановления и собираем всё заново
  let glLost = false;
  const onLost = (e: Event) => { e.preventDefault(); glLost = true; };
  const onRestored = () => { glLost = false; initGL(); layout(true); draw(true); };
  cg.addEventListener('webglcontextlost', onLost);
  cg.addEventListener('webglcontextrestored', onRestored);
  // Слабая видеокарта: раз в 30 кадров смотрим среднее время. Долго — вдвое меньше точек, всё ещё долго — дым замирает,
  // а искры и колесо живут дальше
  let glFrozen = false;
  let detail = 1;
  let slowSum = 0, slowN = -30; // первые полсекунды не считаем: страница ещё догружается
  let glSkip = 0;

  let w = 0, h = 0, mobile = false;
  let ex = 0, ey = 0; // начало шлейфа (под шиной)
  let kx = 0, ky = 0; // видимое пятно контакта: искры и жар
  let len = 1;
  let guards = new Float32Array(MAX_GUARDS * 4);
  let guardN = 0;

  // ---------- осевая линия шлейфа ----------
  const N = 260;
  const path = new Float32Array((N + 1) * 2);
  const cum = new Float32Array(N + 1);

  const buildPath = () => {
    let cx: number, cy: number, rx: number, ry: number, sweep: number;
    if (mobile) {
      cx = w * 0.5; cy = h * 0.5; rx = w * 0.47; ry = h * 0.43; sweep = 300;
    } else {
      cx = w * 0.38; cy = h * 0.53; rx = w * 0.355; ry = h * 0.41; sweep = 300;
    }
    const th0 = Math.atan2((ey - cy) / ry, (ex - cx) / rx);
    const SW = (sweep * Math.PI) / 180;
    for (let i = 0; i <= N; i++) {
      const p = i / N;
      const th = th0 + p * SW;
      // лёгкая волна, чтобы ось не была идеальным эллипсом
      const k = 1 + Math.sin(th * 2.3 + 0.7) * 0.035;
      let x = cx + Math.cos(th) * rx * k;
      let y = cy + Math.sin(th) * ry * k;
      // у шины дым прижат к земле и бьёт почти прямо назад
      const grip = 1 - smooth(0, 0.17, p);
      x = x * (1 - grip) + (ex - p * rx * 2.4) * grip;
      y = y * (1 - grip) + (ey - p * 30) * grip;
      path[i * 2] = x;
      path[i * 2 + 1] = y;
      cum[i] = i === 0 ? 0 : cum[i - 1] + Math.hypot(x - path[i * 2 - 2], y - path[i * 2 - 1]);
    }
    len = cum[N];
  };

  // карта пути: для каждой клетки — s и n ближайшей точки оси
  const buildMap = () => {
    if (!gl || !prog) return;
    const GW = mobile ? 120 : 220;
    const GH = Math.max(40, Math.round((GW * h) / w));
    const data = new Float32Array(GW * GH * 4);
    for (let gy = 0; gy < GH; gy++) {
      const y = ((gy + 0.5) / GH) * h;
      for (let gx = 0; gx < GW; gx++) {
        const x = ((gx + 0.5) / GW) * w;
        // Сначала грубо ищем ближайшую точку оси через каждые 8, потом уточняем рядом с ней:
        // тот же результат в восемь раз быстрее
        let near = 0, nd = 1e12;
        for (let i = 0; i <= N; i += 8) {
          const qx = path[i * 2] - x, qy = path[i * 2 + 1] - y;
          const d = qx * qx + qy * qy;
          if (d < nd) { nd = d; near = i; }
        }
        let best = 1e12, bs = 0, bn = 0;
        for (let i = Math.max(0, near - 8), end = Math.min(N, near + 8); i < end; i++) {
          const ax = path[i * 2], ay = path[i * 2 + 1];
          const dx = path[i * 2 + 2] - ax, dy = path[i * 2 + 3] - ay;
          const l2 = dx * dx + dy * dy || 1;
          let t = ((x - ax) * dx + (y - ay) * dy) / l2;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const px = ax + dx * t - x, py = ay + dy * t - y;
          const d2 = px * px + py * py;
          if (d2 < best) {
            best = d2;
            bs = (cum[i] + (cum[i + 1] - cum[i]) * t) / len;
            // знак: с какой стороны оси точка
            const cr = dx * (y - ay) - dy * (x - ax);
            bn = Math.sqrt(d2) * (cr < 0 ? -1 : 1);
          }
        }
        // за началом пути дыма нет
        if (bs <= 0.0005) bs = -1;
        const o = (gy * GW + gx) * 4; // строка 0 = верх, шейдер берёт y/h
        data[o] = bs;
        data[o + 1] = bn;
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, GW, GH, 0, gl.RGBA, gl.FLOAT, data);
  };

  // Карта шлейфа дорогая (миллионы операций): пересобираем, только если сменился размер или место колеса
  let mapKey = '';
  const layout = (force = false) => {
    const r = cv.getBoundingClientRect();
    w = r.width;
    h = r.height;
    if (!w || !h) return;
    mobile = w < 700 || h > w * 1.1; // телефон или вертикальный планшет: колесо внизу
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (wheelEl) {
      const b = wheelEl.getBoundingClientRect();
      const wx = b.left - r.left + b.width / 2;
      const wy = b.top - r.top + b.height / 2;
      const wr = (b.width / 2) * (500 / 510);
      // пятно контакта: низ шины, чуть позади
      const a = ((mobile ? 96 : 102) * Math.PI) / 180;
      kx = wx + Math.cos(a) * wr * 0.99;
      ky = Math.min(wy + Math.sin(a) * wr * 0.99, h - 4);
      // начало шлейфа прячем внутрь шины: дым выходит из-под неё, без видимого обреза
      ex = wx + Math.cos(a) * wr * 0.86 + wr * 0.1;
      ey = Math.min(wy + Math.sin(a) * wr * 0.9, h - 8);
    }
    const key = [w, h, dpr, ex, ey].map((v) => Math.round(v)).join('|');
    if (force || key !== mapKey) {
      mapKey = key;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // дым мягкий: считаем его в пониженном разрешении, браузер растянет плавно
      const q = (mobile ? 0.55 : 0.62) * Math.min(dpr, 1.5) * detail;
      cg.width = Math.round(w * q);
      cg.height = Math.round(h * q);
      buildPath();
      buildMap();
    }

    const els = [...root.querySelectorAll<HTMLElement>('[data-fx-guard]')].slice(0, MAX_GUARDS);
    guards = new Float32Array(MAX_GUARDS * 4);
    els.forEach((el, i) => {
      const b = el.getBoundingClientRect();
      guards.set([b.left - r.left, b.top - r.top, b.right - r.left, b.bottom - r.top], i * 4);
    });
    guardN = els.length;
  };

  // ---------- искры ----------
  const sparks: Spark[] = [];
  const emitSpark = (boost: number) => {
    const sp = rnd(380, 950) * (0.7 + boost * 0.5) * (mobile ? 0.6 : 1);
    const dir = rnd(-0.55, -0.04);
    sparks.push({ x: kx + rnd(-10, 6), y: ky + rnd(-5, 1), vx: -Math.cos(dir) * sp, vy: Math.sin(dir) * sp, age: 0, life: rnd(0.25, 0.75) });
    if (sparks.length > 90) sparks.shift();
  };

  let t = rnd(0, 50), angle = 0, lastY = scrollY, speed = 0, flow = 0, sparkAcc = 0;

  const step = (dt: number) => {
    t += dt;
    const y = scrollY;
    const v = Math.min(3, Math.abs(y - lastY) / Math.max(dt, 0.001) / 900);
    lastY = y;
    speed += (v - speed) * Math.min(1, dt * (v > speed ? 6 : 1.4));
    // дым течёт от шины к хвосту
    flow += dt * (70 + speed * 900);
    angle -= dt * (12 + speed * 320);
    const a = `rotate(${angle.toFixed(2)}deg)`;
    for (const g of spins) g.style.transform = a;

    sparkAcc += dt * (1.2 + speed * 55);
    while (sparkAcc >= 1) { emitSpark(speed); sparkAcc -= 1; }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt;
      if (s.age >= s.life) { sparks.splice(i, 1); continue; }
      s.vy += 1100 * dt;
      s.vx *= 1 - 1.4 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
  };

  const draw = (force = false) => {
    const boost = Math.min(1, speed);
    // На телефоне дым обновляем через кадр: глаз не замечает, а видеокарта греется вдвое меньше
    const skip = mobile && !force && ++glSkip % 2 === 1;
    if (gl && prog && !glLost && !skip && (!glFrozen || force)) {
      gl.viewport(0, 0, cg.width, cg.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uRes, w, h);
      gl.uniform1f(U.uTime, t);
      gl.uniform1f(U.uFlow, flow);
      gl.uniform1f(U.uLen, len);
      gl.uniform1f(U.uBoost, boost);
      const H = Math.min(h, w * 0.9);
      gl.uniform1f(U.uW0, H * (mobile ? 0.03 : 0.022));
      gl.uniform1f(U.uW1, H * (mobile ? 0.14 : 0.15));
      gl.uniform1f(U.uScale, mobile ? 90 : 150);
      gl.uniform1i(U.uOct, mobile ? 4 : 5);
      gl.uniform4fv(U.uGuard, guards);
      gl.uniform1i(U.uGuardN, guardN);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    ctx.clearRect(0, 0, w, h);
    // жар в пятне контакта
    ctx.save();
    ctx.translate(kx, ky);
    ctx.scale(1, 0.32); // плоское пятно на «асфальте»
    const R = mobile ? 40 : 64;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    glow.addColorStop(0, `rgba(255,110,40,${(0.4 + boost * 0.35).toFixed(3)})`);
    glow.addColorStop(0.35, `rgba(255,90,31,${(0.22 + boost * 0.2).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(255,90,31,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-R, -R, R * 2, R * 2);
    ctx.restore();
    // искры
    ctx.lineCap = 'round';
    for (const s of sparks) {
      const f = s.age / s.life;
      ctx.strokeStyle = `rgba(255,${Math.round(150 - 70 * f)},40,${((1 - f) * 0.95).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.028, s.y - s.vy * 0.028);
      ctx.stroke();
    }
  };

  layout();
  for (let i = 0; i < 20; i++) step(1 / 30);
  draw(true);

  let raf = 0, last = 0, visible = true;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (gl && !glFrozen && ++slowN > 0) {
      slowSum += dt;
      if (slowN === 30) {
        // Сначала упрощаем дым, останавливаем только ниже ~24 кадров: ровные 30 — это режим экономии заряда, а не слабый телефон
        const frame = slowSum / slowN;
        if (detail === 1 && frame > 0.024) { detail = 0.5; layout(true); }
        else if (detail < 1 && frame > 0.042) glFrozen = true;
        slowSum = 0;
        slowN = 0;
      }
    }
    step(dt);
    draw();
    if (visible && !motionPaused()) raf = requestAnimationFrame(loop);
  };
  const start = () => {
    cancelAnimationFrame(raf);
    if (!reduce && visible && !motionPaused()) { last = performance.now(); raf = requestAnimationFrame(loop); }
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { lastY = scrollY; start(); } else cancelAnimationFrame(raf);
  });
  io.observe(root);
  const offMotion = onMotionChange(start);
  let rt = 0;
  const ro = new ResizeObserver(() => {
    clearTimeout(rt);
    rt = window.setTimeout(() => { layout(); draw(true); }, 60);
  });
  ro.observe(cv);
  // Пересчитать, когда догрузятся шрифты и закончится появление колеса и текста:
  // до этого размеры текста и положение шины ещё меняются
  let alive = true;
  const relayout = () => { if (alive) { layout(); draw(true); } };
  document.fonts?.ready.then(relayout);
  const settle = window.setTimeout(relayout, 1500);
  start();
  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    clearTimeout(rt);
    clearTimeout(settle);
    offMotion();
    io.disconnect();
    ro.disconnect();
    cg.removeEventListener('webglcontextlost', onLost);
    cg.removeEventListener('webglcontextrestored', onRestored);
    if (gl) {
      if (prog) gl.deleteProgram(prog);
      if (tex) gl.deleteTexture(tex);
      if (buf) gl.deleteBuffer(buf);
    }
  };
}

export function HeroFx({ host, className = '' }: { host: RefObject<HTMLElement | null>; className?: string }) {
  const glRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    const run = () => {
      if (host.current && glRef.current && fxRef.current) stop = startFx(host.current, glRef.current, fxRef.current);
    };
    // Сначала текст, потом эффект: ждём, пока браузер освободится (в Safari такого события нет — короткая пауза)
    const idle = 'requestIdleCallback' in window;
    const id = idle ? requestIdleCallback(run, { timeout: 800 }) : setTimeout(run, 150);
    return () => {
      if (idle) cancelIdleCallback(id as number);
      else clearTimeout(id);
      stop?.();
    };
  }, [host]);

  return (
    <div aria-hidden="true" className={`pointer-events-none ${className}`}>
      <canvas ref={glRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={fxRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
