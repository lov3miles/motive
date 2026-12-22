import { GEO, RIM_W, TILES, TY_W } from './wheelData';
import atlasL from '../../assets/wheel/wheel-l.avif';
import atlasS from '../../assets/wheel/wheel-s.avif';
import { fullscreen, GUARD_GLSL, program, setGuards, type Guards, type Uniforms } from './gl';

/**
 * Колесо. Это не модель и не вращающаяся картинка, а разложенный снимок (scripts/wheel):
 *   среднее по обороту S — блики обода и шины, стоит на месте;
 *   одна доля 72° с составляющими света D0…D5 — спицы, гайки, отверстия, шашки.
 * Каждой из пяти долей достаётся свой вес составляющих, поэтому металл поворачивается, а свет студии — нет.
 * Суппорт — отдельная неподвижная плитка: он виден там, где перед ним нет спицы.
 */

const KR = 5, KT = 3, HARM = 10;
const f = (v: number) => (Number.isInteger(v) ? `${v}.0` : `${v}`);
const v4 = (a: readonly number[]) => `vec4(${a.map(f).join(',')})`;

const VERT = 'layout(location=0) in vec2 a; out vec2 p; void main() { p = a; gl_Position = vec4(a, 0.0, 1.0); }';

const FRAG = `
in vec2 p;                 // -1…1 по блоку колеса, y вверх
out vec4 outColor;
uniform sampler2D uA;
uniform float uAng, uSpan, uLod, uHeat, uHalf, uVeil;
uniform int uTaps;
uniform vec2 uMid;         // центр колеса, css-пиксели первого экрана
uniform float uRim[${5 * KR}];
uniform float uTy[${5 * KT}];
${GUARD_GLSL}
${Object.entries(TILES).map(([k, t]) => `const vec4 T_${k} = ${v4(t)};`).join('\n')}
const float PI = 3.14159265, SEC = 1.25663706;
const float RIM = ${f(GEO.rim)}, TY = ${f(GEO.ty)}, SPLIT = 0.78;
const float GROUND = 0.968;                       // шина чуть примята о землю
const vec3 PAPER = vec3(0.969, 0.969, 0.961);     // фон страницы

vec4 tile(vec4 t, vec2 uv) { return textureLod(uA, t.xy + uv * t.zw, uLod); }
float diff(vec4 t, vec2 uv) { return tile(t, uv).g - 0.502; }
float wave(vec4 a, vec4 b, vec4 c, vec2 uv, float ph, float lod) {
  return textureLod(uA, a.xy + uv * a.zw, lod).g - 0.502
    + (textureLod(uA, b.xy + uv * b.zw, lod).g - 0.502) * cos(ph) + (textureLod(uA, c.xy + uv * c.zw, lod).g - 0.502) * sin(ph);
}

void main() {
  float r = length(p);
  if (r > 0.995) { outColor = vec4(0.0); return; }
  float th = atan(p.y, p.x);
  // пятно контакта: боковина у земли сжимается, низ шины плоский, но в дугу переходит плавно
  if (p.y < 0.0 && r > RIM) {
    float rg = GROUND / max(-p.y / r, 0.5);
    float e = max(0.014 - abs(rg - 0.981), 0.0);
    rg = min(rg, 0.981) - e * e / 0.056;
    r = RIM + (r - RIM) * (0.981 - RIM) / (rg - RIM);
    if (r > 0.995) { outColor = vec4(0.0); return; }
  }
  // узор: один замер, а на скорости — несколько вдоль дуги, как смаз на выдержке
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  float res = 0.0, front = 0.0, alpha = 0.0;
  for (int i = 0; i < uTaps; i++) {
    float a = uAng + (uTaps > 1 ? ((float(i) + 0.5 + jit) / float(uTaps) - 0.5) * uSpan : 0.0);
    float t = th - a;
    float j = floor(t / SEC + 0.5), l = t - j * SEC;
    int s = int(j - 5.0 * floor(j / 5.0));
    if (r < SPLIT) {
      vec2 uv = vec2(r * cos(l) / RIM, 0.5 - r * sin(l) * ${f(1 / GEO.rh)});
      res += diff(T_rim0, uv)
        + diff(T_rim1, uv) * uRim[s * ${KR}] + diff(T_rim2, uv) * uRim[s * ${KR} + 1] + diff(T_rim3, uv) * uRim[s * ${KR} + 2]
        + diff(T_rim4, uv) * uRim[s * ${KR} + 3] + diff(T_rim5, uv) * uRim[s * ${KR} + 4];
      front += tile(T_mask, uv).g;
      alpha += 1.0;
      vec2 q = r * vec2(cos(t), sin(t));
      if (r < ${f(GEO.cap)}) res += wave(T_cap0, T_cap1, T_cap2, vec2(q.x, -q.y) * ${f(0.5 / GEO.cap)} + 0.5, a, uLod + 0.8); // знак в атласе вдвое крупнее
      q -= vec2(${f(GEO.val[0])}, ${f(GEO.val[1])});
      if (max(abs(q.x), abs(q.y)) < ${f(GEO.val[2])}) res += wave(T_val0, T_val1, T_val2, vec2(q.x, -q.y) * ${f(0.5 / GEO.val[2])} + 0.5, a, uLod);
    } else {
      vec2 uv = vec2(l / SEC + 0.5, (r - TY) / (1.0 - TY));
      res += diff(T_ty0, uv) + diff(T_ty1, uv) * uTy[s * ${KT}] + diff(T_ty2, uv) * uTy[s * ${KT} + 1] + diff(T_ty3, uv) * uTy[s * ${KT} + 2];
      alpha += tile(T_tyA, uv).g;
      if (r > ${f(GEO.let[0])} && r < ${f(GEO.let[1])}) {
        float k = floor(t / PI);
        res += wave(T_let0, T_let1, T_let2, vec2(t / PI - k, (r - ${f(GEO.let[0])}) * ${f(1 / (GEO.let[1] - GEO.let[0]))}), a + k * PI, uLod);
      }
    }
  }
  float n = 1.0 / float(uTaps);
  res *= n; front *= n; alpha *= n;

  vec2 polar = vec2(fract(th / (2.0 * PI) + 1.0), min(r, 1.0));
  vec3 mean = tile(T_S, polar).rgb;
  vec3 col = mean + res;

  // суппорт за спицами, тень спиц ложится и на него
  vec2 c = (vec2(p.x, -p.y) - vec2(${f(GEO.cal[0])}, ${f(GEO.cal[1])})) / vec2(${f(GEO.cal[2])}, ${f(GEO.cal[3])});
  if (all(greaterThan(c, vec2(0.0))) && all(lessThan(c, vec2(1.0)))) {
    float cov = tile(T_calA, c).g;
    vec3 body = tile(T_cal, c).rgb;
    col = mix(col * (1.0 - cov) + body * (1.12 - 0.35 * front), col, front);
  }

  // оранжевый отсвет искр и раскалённой резины снизу
  col = max(col, 0.0);
  float h = tile(T_H, polar).g;
  float relief = clamp((col.g + 0.05) / (mean.g + 0.05), 0.3, 2.2);
  col = pow(pow(col, vec3(2.2)) + vec3(1.0, 0.30, 0.06) * h * h * relief * uHeat, vec3(1.0 / 2.2));

  // Под текстом светлее. Общая бледность колеса — не здесь, а в --wheel-strength (index.css)
  vec2 px = uMid + vec2(p.x, -p.y) * uHalf;
  float show = mix(uVeil, 1.0, guardAt(px));
  col = mix(PAPER, min(col, 1.0), show);
  outColor = vec4(col * alpha, alpha);
}`;

export type WheelFrame = { angle: number; span: number; heat: number; guards: Guards };
export type WheelGl = {
  /** Размер блока и видимая часть; draw после этого обязателен */
  layout(o: { size: number; midX: number; midY: number; heroW: number; heroH: number; mobile: boolean; scale: number; strength: number }): void;
  draw(f: WheelFrame): void;
  dispose(): void;
};

const weights = (h: readonly number[], k: number, ph: number) => {
  let v = 0;
  for (let i = 0; i < HARM; i++) {
    const o = (k * HARM + i) * 2;
    v += h[o] * Math.cos(i * ph) + h[o + 1] * Math.sin(i * ph);
  }
  return v;
};

/** null — WebGL нет или атлас не открылся: тогда на месте колеса обычная картинка */
export async function createWheel(cv: HTMLCanvasElement, big: boolean, onLoss: (lost: boolean) => void): Promise<WheelGl | null> {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  let tex: WebGLTexture | null = null, buf: WebGLBuffer | null = null, prog: WebGLProgram | null = null;
  let u: Uniforms = () => null;
  const build = async () => {
    const [made, bmp] = await Promise.all([
      program(gl, VERT, FRAG),
      fetch(big ? atlasL : atlasS, { priority: 'low' } as RequestInit)
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        .then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
        .catch(() => null),
    ]);
    if (!made || !bmp || gl.isContextLost()) return false;
    ({ prog, u } = made);
    gl.useProgram(prog);
    buf = fullscreen(gl);
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    bmp.close();
    return true;
  };
  if (!(await build())) return null;

  let ok = true;
  let last: Parameters<WheelGl['layout']>[0] | null = null;
  let frame: WheelFrame | null = null;
  let taps = 8;
  const rim = new Float32Array(5 * KR), ty = new Float32Array(5 * KT);

  const api: WheelGl = {
    layout(o) {
      last = o;
      if (!ok) return;
      const R = big ? GEO.R : GEO.R / 2;
      // На обычном мониторе считаем вдвое плотнее экрана: кромки спиц и отверстия диска остаются резкими.
      // Плотнее атласа считать незачем
      const dpr = o.mobile ? Math.min(devicePixelRatio || 1, 2) : 2;
      const px = Math.max(64, Math.min(Math.round(o.size * dpr * o.scale), Math.round(R * 2.15)));
      if (cv.width !== px) cv.width = cv.height = px;
      gl.viewport(0, 0, px, px);
      // Правый край колеса за экраном: эти точки не считаем
      const half = o.size / 2, k = px / o.size;
      const x1 = Math.min(px, Math.ceil((o.heroW - (o.midX - half)) * k));
      const y1 = Math.min(px, Math.ceil((o.heroH - (o.midY - half)) * k));
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, px - y1, Math.max(1, x1), Math.max(1, y1));
      gl.uniform2f(u('uMid'), o.midX, o.midY);
      gl.uniform1f(u('uHalf'), half);
      // Под буквами колесо не сильнее 0,3, какой бы ни была общая сила: контраст текста не падает ниже 4,5
      gl.uniform1f(u('uVeil'), Math.min(1, 0.3 / o.strength));
      gl.uniform1f(u('uLod'), Math.max(0, Math.log2((R * 2) / px) - 0.2));
      taps = 5;
    },
    draw(fr) {
      frame = fr;
      if (!ok) return;
      for (let s = 0; s < 5; s++) {
        const ph = fr.angle + (s * Math.PI * 2) / 5;
        for (let k = 0; k < KR; k++) rim[s * KR + k] = weights(RIM_W, k, ph);
        for (let k = 0; k < KT; k++) ty[s * KT + k] = weights(TY_W, k, ph);
      }
      gl.uniform1fv(u('uRim'), rim);
      gl.uniform1fv(u('uTy'), ty);
      gl.uniform1f(u('uAng'), fr.angle % (Math.PI * 2));
      gl.uniform1f(u('uSpan'), fr.span);
      // Смаз длиннее пары точек — берём замеры вдоль дуги
      gl.uniform1i(u('uTaps'), Math.max(1, Math.min(taps, Math.ceil((Math.abs(fr.span) * cv.width) / 14))));
      gl.uniform1f(u('uHeat'), fr.heat);
      setGuards(gl, u, fr.guards);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      ok = false;
      cv.removeEventListener('webglcontextlost', onLost);
      cv.removeEventListener('webglcontextrestored', onBack);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    },
  };
  const onLost = (e: Event) => { e.preventDefault(); ok = false; onLoss(true); };
  const onBack = async () => {
    if (!(await build())) return;
    ok = true;
    if (last && frame) { api.layout(last); api.draw(frame); }
    onLoss(false);
  };
  cv.addEventListener('webglcontextlost', onLost);
  cv.addEventListener('webglcontextrestored', onBack);
  return api;
}
