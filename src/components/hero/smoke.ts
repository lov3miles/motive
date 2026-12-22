import { GUARD_GLSL, program, setGuards, type Guards, type Uniforms } from './gl';

/**
 * Дым покрышки. Не туман и не лента, а клубы: каждый рождается у пятна контакта, растёт, замедляется
 * и идёт по той же дуге — влево по низу экрана, вверх по левому краю и обратно к шапке.
 * Форму клубу даёт объёмный шум «цветной капусты» (его один раз считает видеокарта): у шины клубы плотные,
 * дальше шум выедает их до рваных прядей. Свет сверху, нижняя сторона шлейфа в тени, у шины — оранжевый отсвет.
 * Часть клубов тащит за собой сама шина: они лезут вверх по её краю, как при настоящей пробуксовке.
 */

const NOISE = 64;
const STRIDE = 12;

const NOISE_FRAG = `
in vec2 v;
out vec4 o;
uniform float uZ;
vec3 hash(vec3 p) {
  uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673u, 3812015801u, 2798796415u);
  uint n = q.x ^ q.y ^ q.z;
  return vec3(n * 1597334673u, n * 3812015801u, n * 2798796415u) / 4294967295.0;
}
// ближайшая точка в клетке: из перевёрнутого расстояния получаются круглые «кочки»
float cells(vec3 p, float n) {
  p *= n;
  vec3 i = floor(p), f = p - i;
  float d = 1.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 c = vec3(x, y, z), q = c + hash(mod(i + c, n)) - f;
    d = min(d, dot(q, q));
  }
  return 1.0 - sqrt(d);
}
float h(vec3 p) { return cells(p, 4.0) * 0.56 + cells(p + 0.37, 9.0) * 0.29 + cells(p + 0.71, 19.0) * 0.15; }
void main() {
  vec3 p = vec3(v, uZ);
  float e = 1.0 / ${NOISE}.0, c = h(p);
  vec3 g = vec3(h(p + vec3(e, 0, 0)), h(p + vec3(0, e, 0)), h(p + vec3(0, 0, e))) - c;
  o = vec4(g * 3.2 + 0.5, clamp((c - 0.18) * 1.55, 0.0, 1.0));
}`;
const NOISE_VERT = 'layout(location=0) in vec2 a; out vec2 v; void main() { v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }';

const VERT = `
layout(location=0) in vec2 aQ;
layout(location=1) in vec4 aA;   // x, y, радиус, направление потока
layout(location=2) in vec4 aB;   // зерно, износ 0…1, непрозрачность, поворот узора
layout(location=3) in vec4 aC;   // смещение от оси к свету, ширина шлейфа, можно ли поверх шины, вытянутость
uniform vec2 uRes;
out vec2 vQ, vPx, vS;       // vS — то же место клуба, но в осях экрана: свет у всех клубов общий
flat out vec4 vB, vC;
flat out float vRot;
void main() {
  float c = cos(aA.w), s = sin(aA.w);
  vec2 q = aQ * vec2(aC.w, 1.0) * aA.z;
  vPx = aA.xy + vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  vQ = aQ;
  vS = vec2(c * aQ.x - s * aQ.y, s * aQ.x + c * aQ.y);
  vB = aB; vC = vec4(aC.xy, aC.z, aA.z);
  vRot = aB.w - aA.w;
  gl_Position = vec4((vPx / uRes * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
}`;

const FRAG = `
in vec2 vQ, vPx, vS;
flat in vec4 vB, vC;
flat in float vRot;
out vec4 outColor;
uniform sampler3D uN;
uniform float uTime, uHeat, uFade;
uniform vec3 uWheel;       // центр и радиус шины
uniform vec3 uHot;         // пятно контакта и радиус отсвета
${GUARD_GLSL}
const vec2 LIGHT = vec2(-0.38, -0.92);
void main() {
  float rr = dot(vQ, vQ);
  if (rr >= 1.0) discard;
  float wear = vB.y, body = 1.0 - rr;
  float cs = cos(vB.w), sn = sin(vB.w);
  vec2 q = vec2(cs * vQ.x - sn * vQ.y, sn * vQ.x + cs * vQ.y);
  vec3 p = vec3(q * mix(0.125, 0.17, wear) + vB.x * vec2(3.17, 7.31), vB.x * 5.7 + uTime * 0.016);
  vec4 a = texture(uN, p);
  // мелкие завитки сдвинуты крупными: рвутся и закручиваются, а не едут рисунком
  vec4 b = texture(uN, p * 2.17 + (a.xyz - 0.5) * 0.30 + vec3(0.0, 0.0, uTime * 0.03));
  float n = a.a * 0.70 + b.a * 0.30;
  float d = body * 1.1 + (n - 0.5) * mix(1.6, 2.2, wear) - mix(0.30, 0.64, wear);
  float dens = smoothstep(0.0, mix(0.62, 1.05, wear), d) * smoothstep(0.0, 0.42, body);
  if (dens < 0.004) discard;

  // наклон поверхности клуба: шар + рельеф шума, повёрнутый обратно на экран
  vec2 g = (a.xy - 0.5) * 1.7 + (b.xy - 0.5) * 0.7;
  float c2 = cos(vRot), s2 = sin(vRot);
  g = vec2(c2 * g.x + s2 * g.y, -s2 * g.x + c2 * g.y);
  vec3 nrm = normalize(vec3(vS * mix(0.55, 0.25, wear) + g * mix(1.5, 0.9, wear), 0.62));
  float lit = dot(nrm, normalize(vec3(LIGHT, 0.75))) * 0.5 + 0.5;
  // тень самого шлейфа: сторона от света темнее, в складках темнее
  float side = clamp(vC.x + dot(vS, LIGHT) * vC.w / max(vC.y, 1.0), -1.0, 1.0) * 0.5 + 0.5;
  float fold = smoothstep(0.15, 0.75, n);
  float l = lit * 0.74 + side * 0.40 + fold * 0.30 - 0.36;
  l = smoothstep(0.0, 0.95, l);
  vec3 lo = mix(vec3(0.42, 0.42, 0.432), vec3(0.44, 0.44, 0.452), wear);
  vec3 col = mix(lo, vec3(0.985, 0.984, 0.98), l);

  // отсвет искр и жара
  vec2 hv = uHot.xy - vPx;
  float hd = length(hv) / uHot.z;
  float glow = exp(-hd * hd * 1.5) * (0.45 + 0.75 * clamp(dot(nrm.xy, hv / max(length(hv), 1.0)) + 0.35, 0.0, 1.0)) * uHeat;
  col = mix(col, vec3(1.0, 0.50, 0.20) * (0.55 + 0.5 * l), clamp(glow, 0.0, 0.85));

  // за шиной дыма не видно; у самого пятна контакта клубы выходят и перед ней
  float inside = smoothstep(1.0, -3.0, length(vPx - uWheel.xy) - uWheel.z);
  float over = vC.z * 0.4 * smoothstep(0.10, 0.0, length((vPx - uHot.xy) * vec2(0.4, 1.0)) / uWheel.z) * smoothstep(0.07, -0.07, (vPx.x - uHot.x) / uWheel.z);
  // Дым не темнее колеса; у раскалённой резины он остаётся живым.
  // Дальний конец прозрачен и сам по себе: если бледнить его наравне, подъём и завиток у шапки пропадают
  float al = dens * vB.z * mix(uFade, min(1.0, uFade * 1.9), clamp(glow * 1.6 + smoothstep(0.35, 0.8, wear), 0.0, 1.0)) * mix(1.0, over, inside) * mix(0.16, 1.0, guardAt(vPx));
  outColor = vec4(col * al, al);
}`;

export type SmokeLayout = {
  w: number; h: number; mobile: boolean; scale: number; strength: number; guards: Guards;
  /** Осевая линия шлейфа: точки x, y подряд, и её длина */
  path: Float32Array; len: number; w0: number; w1: number;
  wheel: [number, number, number]; hot: [number, number]; floor: number;
};
export type Smoke = {
  layout(o: SmokeLayout): void;
  step(dt: number, boost: number): void;
  draw(heat: number): void;
  /** Подготовить шлейф целиком, как будто он горит давно */
  warm(): void;
  dispose(): void;
};

type Puff = { s: number; n: number; seed: number; rot: number; spin: number; size: number; end: number; over: number; age: number; orbit: number; life: number };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export async function createSmoke(cv: HTMLCanvasElement): Promise<Smoke | null> {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  let prog: WebGLProgram | null = null, u: Uniforms = () => null;
  let vao: WebGLVertexArrayObject | null = null, inst: WebGLBuffer | null = null, tex: WebGLTexture | null = null;
  const MAX = 260;
  const data = new Float32Array(MAX * STRIDE);

  const build = async () => {
    const [np, sp] = await Promise.all([program(gl, NOISE_VERT, NOISE_FRAG), program(gl, VERT, FRAG)]);
    if (!np || !sp) return false;
    // шум: 64 слоя, по несколько за кадр, чтобы не подвесить слабую видеокарту
    const tri = gl.createBuffer();
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, tex);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, NOISE, NOISE, NOISE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR);
    const fb = gl.createFramebuffer();
    const nv = gl.createVertexArray();
    gl.bindVertexArray(nv);
    gl.bindBuffer(gl.ARRAY_BUFFER, tri);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (let z = 0; z < NOISE; z++) {
      if (gl.isContextLost()) return false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, z);
      gl.useProgram(np.prog);
      gl.bindVertexArray(nv);
      gl.disable(gl.BLEND);
      gl.viewport(0, 0, NOISE, NOISE);
      gl.uniform1f(np.u('uZ'), (z + 0.5) / NOISE);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (z % 8 === 7) await new Promise((ok) => setTimeout(ok, 12));
    }
    gl.deleteFramebuffer(fb);
    gl.deleteVertexArray(nv);
    gl.deleteBuffer(tri);
    gl.deleteProgram(np.prog);

    ({ prog, u } = sp);
    gl.useProgram(prog);
    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    inst = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
      gl.vertexAttribDivisor(i + 1, 1);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  };
  if (!(await build())) return null;

  let ok = true, time = rnd(0, 60), acc = 0, accY = 0, accO = 0, gust = 0, lastHeat = 0;
  let L: SmokeLayout | null = null;
  // Старые клубы лежат в начале списка и рисуются первыми: свежие — поверх
  const puffs: Puff[] = [];
  const count = () => (L!.mobile ? 72 : 120);

  /** Скорость вдоль шлейфа, доля длины в секунду: у шины бьёт, дальше тянется */
  const pace = (s: number) => {
    const k = L!.mobile ? 0.55 : 1;
    return ((120 * Math.exp(-s * 9) + 58 + 20 * s) * k) / L!.len;
  };
  let travel = 30;
  /** Частые короткие клубы у шины: держат плотный корень шлейфа и растворяются, не дойдя до середины */
  const young = (s = 0): Puff => ({ ...born(s), end: rnd(0.1, 0.4), size: rnd(0.8, 1.45) });
  const perSec = () => (L!.mobile ? 8 : 13);
  const born = (s: number): Puff => ({
    s, n: (Math.random() + Math.random() - 1) * 0.95, seed: Math.random(), rot: rnd(0, 6.28), spin: rnd(-0.22, 0.22), size: rnd(0.75, 1.35),
    end: rnd(0.88, 1), over: Math.random() < 0.55 ? 1 : 0, age: 0, orbit: 0, life: 0,
  });
  const carried = (): Puff => ({ ...born(0), orbit: rnd(0.55, 1.5), life: rnd(1.6, 3.4), over: Math.random() < 0.5 ? 0.8 : 0 });

  const api: Smoke = {
    layout(o) {
      L = o;
      let t = 0;
      for (let i = 0; i < 100; i++) t += 0.01 / pace(i / 100);
      travel = t;
      const q = (o.mobile ? 0.55 : 0.6) * Math.min(devicePixelRatio || 1, 1.5) * o.scale;
      const W = Math.round(o.w * q), H = Math.round(o.h * q);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    },
    warm() {
      puffs.length = 0;
      const list: Puff[] = [];
      for (let i = 0, n = count(); i < n; i++) {
        // равномерно по времени в пути, а не по длине: у шины гуще
        let t = ((i + Math.random()) / n) * travel, s = 0;
        const all = t;
        while (t > 0 && s < 1) { s += pace(s) * 0.1; t -= 0.1; }
        const p = born(s);
        p.age = all;
        p.rot += p.spin * all;
        list.push(p);
      }
      list.sort((a, b) => b.s - a.s);
      puffs.push(...list);
      for (let i = 0, n = perSec() * 4; i < n; i++) {
        const p = young(Math.pow(1 - i / n, 1.4) * 0.3);
        p.age = p.s * travel;
        if (p.s < p.end) puffs.push(p);
      }
      for (let i = 0; i < 5; i++) { const p = carried(); p.age = rnd(0.2, p.life * 0.8); puffs.push(p); }
    },
    step(dt, boost) {
      if (!L) return;
      time += dt * (1 + boost * 1.5);
      // порывы: шина то схватывает, то срывается
      gust += (0.8 + 0.45 * Math.abs(Math.sin(time * 0.9) * Math.sin(time * 0.37 + 1)) - gust) * Math.min(1, dt * 2);
      const run = 1 + boost * 6;
      acc += (dt * run * gust * count()) / travel;
      while (acc >= 1) { acc -= 1; if (puffs.length < MAX) puffs.push(born(0)); }
      accY += dt * perSec() * gust * (1 + boost * 2.5);
      while (accY >= 1) { accY -= 1; if (puffs.length < MAX) puffs.push(young()); }
      accO += dt * (1.1 + boost * 9);
      while (accO >= 1) { accO -= 1; if (puffs.length < MAX) puffs.push(carried()); }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.age += dt * (p.orbit ? 1 + boost * 1.5 : 1);
        p.rot += p.spin * dt * run * 0.8;
        if (!p.orbit) p.s += pace(p.s) * dt * run;
        if (p.orbit ? p.age >= p.life : p.s >= p.end) puffs.splice(i, 1);
      }
    },
    draw(heat) {
      lastHeat = heat;
      if (!ok || !L) return;
      const { path, w0, w1, wheel, hot } = L, N = path.length / 2 - 1;
      let n = 0;
      for (const p of puffs) {
        let x: number, y: number, r: number, dir: number, wear: number, al: number, off: number, wid: number, long: number;
        if (p.orbit) {
          // клуб, прилипший к шине: вверх по левому краю, отстаёт и тает
          const f = p.age / p.life, a = 1.62 + p.orbit * (1 - (1 - f) * (1 - f));
          const R = wheel[2] * (1.0 + 0.02 + 0.10 * f + p.n * 0.03);
          x = wheel[0] + Math.cos(a) * R;
          y = wheel[1] + Math.sin(a) * R;
          r = wheel[2] * (0.045 + 0.12 * f) * p.size;
          dir = a + Math.PI / 2;
          wear = 0.25 + 0.75 * f;
          al = 0.5 * smooth(0, 0.12, f) * (1 - smooth(0.35, 1, f));
          off = 0.2; wid = r * 1.6; long = 1.35;
        } else {
          const at = Math.min(0.9999, p.s) * N, i = at | 0, v = at - i;
          const ax = path[i * 2], ay = path[i * 2 + 1], dx = path[i * 2 + 2] - ax, dy = path[i * 2 + 3] - ay, l = Math.hypot(dx, dy) || 1;
          const grow = Math.pow(p.s, 0.62);
          wid = w0 + (w1 - w0) * grow;
          // клуб гуляет поперёк шлейфа: медленно и у каждого по-своему
          const drift = (p.n + 0.22 * Math.sin(p.age * 0.35 + p.seed * 40)) * wid * 0.72;
          const nx = -dy / l, ny = dx / l;
          x = ax + dx * v + nx * drift;
          y = ay + dy * v + ny * drift;
          r = wid * p.size * 0.92;
          // у шины дым стелется: ниже земли клуб не опускается
          y = Math.min(y, L.floor - r * 0.62 + p.s * p.s * 6000);
          dir = Math.atan2(dy, dx);
          wear = smooth(0.02, 0.8, p.s) * 0.92 + 0.04;
          al = smooth(0, 0.012, p.s) * (1 - smooth(p.end * 0.78, p.end, p.s)) * (0.80 - 0.26 * grow);
          // свет сверху: клубы на светлой стороне шлейфа ярче
          off = ((nx * drift * -0.38 + ny * drift * -0.92) / wid) * 1.1;
          long = 1.1 + 0.45 * p.s;
        }
        if (al < 0.004 || x + r * 1.6 < 0 || y + r * 1.6 < 0 || x - r * 1.6 > L.w || y - r * 1.6 > L.h) continue;
        data.set([x, y, r, dir, p.seed, wear, al, p.rot, off, wid, p.over, long], n * STRIDE);
        n++;
      }
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * STRIDE);
      gl.uniform2f(u('uRes'), L.w, L.h);
      gl.uniform1f(u('uTime'), time);
      gl.uniform1f(u('uHeat'), heat);
      gl.uniform1f(u('uFade'), Math.min(1, L.strength * 1.12));
      gl.uniform3f(u('uWheel'), ...wheel);
      gl.uniform3f(u('uHot'), hot[0], hot[1], wheel[2] * 0.42);
      setGuards(gl, u, L.guards);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    },
    dispose() {
      ok = false;
      cv.removeEventListener('webglcontextlost', onLost);
      cv.removeEventListener('webglcontextrestored', onBack);
      gl.deleteTexture(tex);
      gl.deleteBuffer(inst);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    },
  };
  // Видеокарта может сбросить контекст (часто на телефонах): ждём восстановления и собираем всё заново
  const onLost = (e: Event) => { e.preventDefault(); ok = false; };
  const onBack = async () => { ok = await build(); api.draw(lastHeat); };
  cv.addEventListener('webglcontextlost', onLost);
  cv.addEventListener('webglcontextrestored', onBack);
  return api;
}
