#version 300 es
// Сцена и трассировщик путей для колеса первого экрана. Всё построено формулами (SDF), без чужих моделей и фактур.
// Размеры в миллиметрах, ось колеса — z, камера стоит точно на оси: тогда поворот колеса — это поворот картинки.
precision highp float;
precision highp int;
precision highp sampler2D;

uniform vec2 uRes;        // размер кадра
uniform vec2 uTileOff;    // сдвиг плитки
uniform float uPhi;       // поворот колеса, рад
uniform int uFrame;       // номер прохода (сид шума)
uniform int uUnique;      // 1 — надписи на шине, вентиль и знак на колпачке
uniform int uCaliper;     // 0 — нет, 1 — есть
uniform int uSpokes;      // 1 — обычно, 0 — спицы не видны камере (но бросают тень и отражаются)
uniform int uMode;        // 0 — свет, 1 — маски, 2 — жар снизу
uniform int uBands;       // 1 — считать только места, где есть надписи, знак и вентиль
uniform sampler2D uText;  // рельеф: полоса надписи на шине
uniform sampler2D uCap;   // рельеф: знак на колпачке
out vec4 outColor;

const float PI = 3.14159265;
const float CAM = 1750.0;      // расстояние от камеры до плоскости z = 0
const float RT = 340.0;        // наружный радиус шины
const float FRAME = 353.2;     // видимый радиус шины на плоскости z = 0 (плечо ближе к камере) → 500/510 полукадра

// ---------- шум ----------
uvec4 seed;
uvec4 pcg4d(uvec4 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  v ^= v >> 16u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return v;
}
vec4 rnd4() { seed = pcg4d(seed); return vec4(seed) / 4294967296.0; }
float h31(vec3 p) { uvec4 u = pcg4d(uvec4(ivec4(ivec3(floor(p)), 7))); return float(u.x) / 4294967296.0; }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.07 + 11.3; a *= 0.5; } return s; }

float sq(float x) { return x * x; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

// ---------- материалы ----------
const int M_RUBBER = 0, M_MACH = 1, M_PAINT = 2, M_ROTOR = 3, M_HAT = 4, M_CAL = 5, M_LUG = 6, M_BACK = 7, M_CAP = 8, M_CHROME = 9, M_PIN = 10, M_VALVE = 11, M_BARREL = 12, M_INLAY = 13;

// лицевая поверхность диска: у ступицы утоплена, к ободу поднимается
float faceZ(float r) {
  float t = clamp((r - 58.0) / 184.0, 0.0, 1.0);
  return 56.0 + 46.0 * pow(t, 1.6);
}
float faceSlope(float r) {
  float t = clamp((r - 58.0) / 184.0, 0.0, 1.0);
  return 46.0 * 1.6 * pow(t, 0.6) / 184.0;
}

// ---------- шина ----------
float tyre(vec3 p, float r, float a) {
  float az = abs(p.z);
  // боковина как высота над радиусом: выпуклая, с ребром защиты обода
  float x = r - 293.0;
  float zs = 127.0 - (x < 0.0 ? 0.0135 * x * x : 0.0112 * x * x);
  // Грубая оценка вдали: мелочи считаем только рядом с поверхностью
  float crown = RT - 0.00042 * p.z * p.z;
  float d0 = smax((az - zs) * 0.86, r - crown, 26.0);
  if (d0 > 14.0) return d0 - 6.0;

  float h = 0.0;
  // ребро защиты обода и буртики
  h += 3.2 * exp(-sq((r - 271.5) / 3.0));
  h += 0.7 * smoothstep(0.9, 0.2, abs(r - 281.0));
  h -= 0.5 * smoothstep(0.8, 0.2, abs(r - 265.5));
  // насечка: тонкие рёбра по окружности блоками
  float n5 = a * 180.0 / (2.0 * PI) ;               // 180 групп
  float band1 = smoothstep(282.4, 283.2, r) * smoothstep(287.4, 286.6, r);
  float tri = abs(fract(a * 540.0 / (2.0 * PI)) - 0.5) * 2.0;
  h += band1 * 0.55 * smoothstep(0.25, 0.75, tri);
  float band2 = smoothstep(308.0, 308.8, r) * smoothstep(313.0, 312.2, r);
  h += band2 * 0.55 * smoothstep(0.25, 0.75, tri);

  if (uUnique == 1 && p.z > 0.0) {
    // надпись: рельеф 0,9 мм. По окружности — угол, по высоте — радиус 288…307
    float v = (r - 288.0) / 19.0;
    if (v > 0.0 && v < 1.0) {
      float u = fract(0.5 - a / (2.0 * PI));
      h += 1.15 * texture(uText, vec2(u, 1.0 - v)).r;
    }
  }

  // плечо: 90 шашек, частый ровный ритм. Канавка чуть наклонена и сходит на боковину
  float lean = (az - 90.0) * 0.0011;
  float N = 90.0;
  float cell = (a + lean) * N / (2.0 * PI);
  float f = (cell - floor(cell) - 0.5) * 2.0 * PI / N * r;   // мм от середины шашки
  float half_ = PI / N * r;                                  // полушаг
  float gw = 1.75 + 0.7 * smoothstep(326.0, 340.0, r);
  h -= 7.5 * smoothstep(314.5, 320.0, r) * smoothstep(gw + 0.5, gw - 0.5, half_ - abs(f));
  // короткая канавка посередине шашки и две тонкие ламели
  h -= 4.6 * smoothstep(322.5, 326.0, r) * smoothstep(1.35, 0.65, abs(f));
  float wav = 0.7 * sin(az * 0.55);
  h -= 2.8 * smoothstep(327.5, 330.0, r) * smoothstep(0.62, 0.22, abs(abs(f + wav) - 5.6));
  // кольцевая канавка отделяет плечо от боковины
  h -= 1.7 * smoothstep(1.25, 0.55, abs(r - 321.0));
  // насечка под шашками
  float dash = smoothstep(314.6, 315.4, r) * smoothstep(319.6, 318.9, r);
  h += dash * 0.6 * smoothstep(0.3, 0.7, abs(fract(f / 2.64) - 0.5) * 2.0);
  // продольные канавки протектора
  h -= 7.0 * smoothstep(5.6, 4.4, abs(az - 62.0)) * smoothstep(330.0, 336.0, r);

  return d0 - h * 0.82;
}

// ---------- литой диск ----------
// контур спиц в плоскости: пара спиц, ступица и обод сливаются плавными галтелями
float spokeLine(vec2 w, float hw) {
  vec2 A = vec2(48.0, 17.5), B = vec2(250.0, 60.0);
  vec2 ba = B - A, pa = w - A;
  float t = dot(pa, ba) / dot(ba, ba);
  float d = abs(pa.x * ba.y - pa.y * ba.x) / length(ba);
  // талия посередине, расширение к ободу
  float u = clamp(t, 0.0, 1.0);
  return d - hw - 3.2 * (1.0 - u) * (1.0 - u) - 1.2 * u * u * u;
}
float plan(vec2 w, float r, float hw) {
  float s = smin(spokeLine(w, hw), spokeLine(vec2(w.x, -w.y), hw), 11.0);
  s = smin(s, r - 73.0, 30.0);
  return smin(s, 247.0 - r, 20.0);
}

vec2 wheelBody(vec3 p, float r, vec2 w) {
  float cs = 1.0 / sqrt(1.0 + sq(faceSlope(r)));
  float F = (p.z - faceZ(r)) * cs;
  float bound = max(max(F, 28.0 - p.z), r - 262.0);
  if (bound > 30.0) return vec2(bound - 4.0, float(M_PAINT));
  float dep = max(-F, 0.0);
  // полка на 4,5 мм ниже лицевой грани: двухъярусная спица, как у точёных дисков
  float pl = plan(w, r, 7.6);
  float draft = 0.30 * max(dep - 6.0, 0.0);
  float top = smax(pl + 0.0, F, 1.1);
  float ledge = smax(pl - 4.2 - draft, F + 5.5, 2.6);
  top = smax(top, pl + 0.25 * F - 1.0, 0.6);
  float body = min(top, ledge);
  // толщина: у ступицы больше
  float thick = mix(34.0, 30.0, smoothstep(60.0, 230.0, r));
  body = smax(body, faceZ(r) - thick - p.z, 5.0);

  // колодцы гаек
  vec2 L = 55.0 * vec2(cos(PI / 5.0), sin(PI / 5.0));
  float lr = length(w - L);
  body = smax(body, -max(lr - 14.6 - 1.8 * smoothstep(-3.0, 0.0, F), -(p.z - 34.0)), 1.6);
  // гнездо колпачка
  body = smax(body, -max(r - 32.8, -(p.z - 42.0)), 1.4);

  int m = (F > -0.62 && F < 1.0) ? M_MACH : M_PAINT;
  vec2 res = vec2(body, float(m));

  // гайка: конус-юбка, шестигранник с фаской и углублением
  if (lr < 26.0) {
    vec2 lq = w - L;
    lq = rot(-0.35) * lq;
    float ha = atan(lq.y, lq.x);
    float hs = PI / 3.0;
    ha = mod(ha + hs * 0.5, hs) - hs * 0.5;
    float hx = lr * cos(ha) - 9.3;
    float nz = p.z;
    nz += 6.0;
    float nut = smax(hx, nz - 62.5, 0.7);
    nut = smax(nut, (lr + (nz - 62.5) * 1.6 - 9.6) * 0.53, 0.4);
    nut = smax(nut, -max(lr - 5.4, -(nz - 58.5)), 0.7);
    nut = min(nut, max(lr - 12.4 + (nz - 47.0) * 0.35, nz - 50.0));
    if (nut < res.x) res = vec2(nut, float(M_LUG));
  }
  return res;
}

// колпачок ступицы
vec2 capBody(vec3 p, float r) {
  float z0 = 58.5 - r * r * 0.0021;
  float h = 0.0;
  if (uUnique == 1 && r < 26.0) h = 0.45 * texture(uCap, p.xy / 60.0 * vec2(1.0, -1.0) + 0.5).r;
  float d = smax(r - 31.6, p.z - z0 - h, 1.6);
  // проточка между хромированным кольцом и вставкой
  d = smax(d, 0.55 - max(abs(r - 26.6), z0 - 1.0 - p.z), 0.4);
  int m = r > 26.6 ? M_CHROME : (h > 0.22 ? M_INLAY : M_CAP);
  return vec2(d, float(m));
}

// закраина и бочка обода: тело вращения
vec2 rimBody(vec3 p, float r) {
  // бочка: ступень к монтажному ручью
  float rb = 237.0 - 9.0 * smoothstep(38.0, 8.0, p.z) + 5.0 * smoothstep(-30.0, -60.0, p.z);
  float barrel = max(rb - r, -(p.z + 112.0));
  barrel = max(barrel * 0.93, max(p.z - 92.0, r - 262.0));
  // полка обода и закраина
  float zf = 102.6;
  float lip = smax(246.0 - r, p.z - zf, 1.6);
  lip = smax(lip, r - 253.0, 1.0);
  lip = max(lip, 60.0 - p.z);
  float groove = max(abs(r - 250.2) - 2.1, zf - 4.6 - p.z);   // проточка по краю: тёмная линия отделяет закраину
  lip = smax(lip, -groove, 0.9);
  // закраина: скруглённый борт
  vec2 q = vec2(r - 257.0, p.z - 104.0);
  float fl = length(max(abs(q) - vec2(2.2, 3.0), 0.0)) - 3.1;
  float web = max(max(251.0 - r, r - 260.0), max(p.z - 104.0, 40.0 - p.z));
  float lipAll = smin(lip, min(fl, web), 1.4);
  if (lipAll < barrel) return vec2(lipAll, float(p.z < zf - 2.2 && r < 253.0 ? M_PAINT : M_MACH));
  return vec2(barrel, float(M_BARREL));
}

// ---------- тормозной диск ----------
vec2 rotor(vec3 p, float r, float a) {
  float zf = 4.0;
  float slab = max(max(r - 186.0, 124.0 - r), max(p.z - zf, -30.0 - p.z));
  float dHat = smax(r - 112.0, p.z - 30.0, 6.0);
  dHat = max(dHat, -30.0 - p.z);
  float web = max(max(r - 126.0, p.z + 6.0), -24.0 - p.z);  // перемычка с плавающим креплением
  if (min(slab, min(dHat, web)) > 9.0) return vec2(min(slab, min(dHat, web)) - 3.0, float(M_ROTOR));
  float ring = smax(smax(r - 186.0, 124.0 - r, 0.8), p.z - zf, 1.4);
  ring = max(ring, -30.0 - p.z);
  if (abs(p.z - zf) < 7.0) {
    // 10 одинаковых долей: два изогнутых ряда отверстий и проточка
    float S = 2.0 * PI / 10.0;
    for (int j = 0; j < 3; j++) {
      float a0 = (j == 0 ? -0.205 : (j == 1 ? -0.085 : 0.12));
      for (int i = 0; i < 4; i++) {
        float ri = 135.5 + float(i) * 13.2 + (j == 1 ? 6.4 : (j == 2 ? 3.0 : 0.0));
        float ai = a0 + (ri - 128.0) * 0.0036;
        float da = mod(a - ai + S * 0.5, S) - S * 0.5;
        float dh = length(vec2(ri * da * 1.0, r - ri)) - 3.3;
        ring = smax(ring, -max(dh + 0.9 * smoothstep(-1.2, 0.0, p.z - zf) * -1.0, -(p.z + 14.0)), 0.5);
      }
    }
    float as = 0.225 + (r - 128.0) * 0.0044;
    float ds = mod(a - as + S * 0.5, S) - S * 0.5;
    vec2 sq2 = vec2(abs(ds) * r * 0.86, max(abs(r - 155.0) - 21.0, 0.0));
    ring = smax(ring, -max(length(sq2) - 1.9, zf - 3.6 - p.z), 0.5);
  }
  vec2 res = vec2(ring, float(M_ROTOR));
  if (web < res.x) res = vec2(web, float(M_HAT));
  if (dHat < res.x) res = vec2(dHat, float(M_HAT));
  // плавающие втулки
  float S2 = 2.0 * PI / 10.0;
  float db = mod(a + S2 * 0.5, S2) - S2 * 0.5;
  vec2 pb = vec2(r * cos(db) - 119.5, r * sin(db));
  float pin = smax(length(pb) - 6.4, p.z - 5.4, 0.9);
  pin = smax(pin, -max(length(pb) - 3.4, 3.6 - p.z), 0.6);
  if (pin < res.x) res = vec2(pin, float(M_PIN));
  return res;
}

// ---------- суппорт (не вращается) ----------
const float CAL_ANG = 3.14159265 + 0.62;   // внизу слева
vec2 caliper(vec3 p) {
  vec2 c = rot(-CAL_ANG) * p.xy;           // c.x — от оси наружу, c.y — по касательной
  float r = length(c);
  float bx = max(max(abs(c.y) - 78.0, abs(c.x - 160.0) - 52.0), max(p.z - 38.0, -40.0 - p.z));
  if (bx > 12.0) return vec2(bx - 2.0, float(M_CAL));
  // контур: дуга по внешнему краю, срезанные углы, поджатая талия
  float ay = abs(c.y);
  float outer = r - 199.0 + 0.0016 * ay * ay;
  float inner = 128.0 + 0.0040 * ay * ay - c.x;
  float side = ay - 68.0;
  float pl = smax(smax(outer, inner, 16.0), smax(side, (ay * 0.8 + (c.x - 160.0) * 0.6 - 72.0), 10.0), 16.0);
  pl = smax(pl, (ay * 0.86 - (c.x - 160.0) * 0.5 - 70.0), 12.0);
  // лицо: слегка выпуклое, скруглённые края
  float zc = 29.0 - 0.0010 * c.y * c.y - 0.0016 * sq(c.x - 166.0);
  float d = smax(pl, p.z - zc, 9.0);
  // приливы под поршни: три, средний крупнее
  float yb = ay < 21.0 ? c.y : (ay - 42.0);
  float rb = ay < 21.0 ? 18.5 : 16.5;
  float b = length(vec2(c.x - 156.0, yb)) - rb;
  float boss = smax(b, p.z - zc - 3.4, 3.4);
  d = smin(d, boss, 5.0);
  // круглая выборка на приливе
  d = smax(d, -max(b + 6.0, zc + 1.8 - p.z), 1.4);
  // перемычка над диском: выборка с внешнего края и ребро
  float win = max(max(abs(ay - 21.0) - 11.0, abs(c.x - 188.0) - 5.0), 14.0 - p.z);
  d = smax(d, -win, 3.0);
  // паз для диска
  d = max(d, -max(abs(p.z + 13.0) - 18.5, r - 189.0));
  vec2 res = vec2(d, float(M_CAL));
  // болты стяжки
  vec2 bq = vec2(c.x - 181.0, ay - 55.0);
  float bo = length(bq);
  float bolt = smax(bo - 5.6, p.z - zc - 2.2, 0.8);
  bolt = smax(bolt, -max(bo - 2.9, zc - 0.4 - p.z), 0.4);
  if (bolt < res.x) res = vec2(bolt, float(M_LUG));
  // штуцер прокачки
  float bl = length(vec2(c.x - 139.0, ay - 60.0));
  float nip = max(bl - 3.6, p.z - 36.0);
  nip = max(nip, 10.0 - p.z);
  if (nip < res.x) res = vec2(nip, float(M_PIN));
  // колодка выглядывает у внутреннего края
  float pad = smax(max(r - 190.0, 123.0 - r), max(ay - 45.0, abs(p.z - 8.6) - 4.2), 2.0);
  pad = smax(pad, -max(ay - 1.4, 11.4 - p.z), 0.6);
  if (pad < res.x) res = vec2(pad, float(M_HAT));
  return res;
}

// вентиль: между парами спиц, наклонён к оси
vec2 valve(vec3 p) {
  vec2 v = rot(-PI / 5.0 * 1.0) * p.xy;
  vec3 q = vec3(v, p.z);
  if (length(q - vec3(228.0, 0.0, 62.0)) > 46.0) return vec2(length(q - vec3(228.0, 0.0, 62.0)) - 40.0, float(M_VALVE));
  vec3 A = vec3(238.0, 0.0, 44.0), B = vec3(222.0, 0.0, 76.0);
  vec3 ba = normalize(B - A);
  float t = dot(q - A, ba);
  float rad = length(q - A - ba * t);
  float L = length(B - A);
  float stem = smax(rad - 4.6, max(-t, t - L * 0.62), 1.0);
  float base = smax(rad - 8.0 + t * 0.22, max(-t - 4.0, t - 11.0), 2.0);
  float cap = smax(rad - 4.1 - 0.35 * step(0.5, fract(atan(q.y, dot(q - A, normalize(vec3(ba.z, 0.0, -ba.x)))) * 18.0 / (2.0 * PI))), max(L * 0.58 - t, t - L), 1.4);
  vec2 res = vec2(smin(stem, base, 3.0), float(M_VALVE));
  if (cap < res.x) res = vec2(cap * 0.9, float(M_LUG));
  return res;
}

int gSkipSpokes = 0;
vec2 map(vec3 pw) {
  vec3 p = pw;
  p.xy = rot(-uPhi) * pw.xy;
  float r = length(p.xy);
  float a = atan(p.y, p.x);
  vec2 res = vec2(1e5, -1.0);

  float dt = tyre(p, r, a);
  // внутренность шины не нужна: внутри обода её закрывает бочка
  dt = max(dt, 256.0 - r);
  res = vec2(dt, float(M_RUBBER));

  if (r < 285.0) {
    float S = 2.0 * PI / 5.0;
    float a5 = mod(a + S * 0.5, S) - S * 0.5;
    vec2 w = r * vec2(cos(a5), abs(sin(a5)));
    vec2 o;
    if (gSkipSpokes == 0) {
      o = wheelBody(p, r, w); if (o.x < res.x) res = o;
      if (r < 48.0) { o = capBody(p, r); if (o.x < res.x) res = o; }
      else { float g = max(r - 34.0, p.z - 60.0); if (g < res.x) res = vec2(max(g, 4.0), float(M_CAP)); }
    }
    o = rimBody(p, r); if (o.x < res.x) res = o;
    o = rotor(p, r, a); if (o.x < res.x) res = o;
    if (uUnique == 1) { o = valve(p); if (o.x < res.x) res = o; }
    // щит за тормозным диском закрывает просвет
    float back = max(p.z + 58.0, r - 236.0);
    if (back < res.x) res = vec2(back, float(M_BACK));
  }
  if (uCaliper == 1) { vec2 o = caliper(pw); if (o.x < res.x) res = o; }
  return res;
}

vec3 normalAt(vec3 p, float e) {
  vec3 n = vec3(0.0);
  for (int i = min(uFrame, 0); i < 4; i++) {
    vec3 k = 0.5773 * (2.0 * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.0);
    n += k * map(p + k * e).x;
  }
  return normalize(n);
}

// ---------- студия ----------
// прямоугольный софтбокс: центр, оси, полуразмеры; возвращает яркость с мягким спадом к краям
float box(vec3 o, vec3 d, vec3 c, vec3 look, vec2 hs, float soft) {
  vec3 n = normalize(look - c);
  float dn = dot(d, n);
  if (dn >= -0.001) return 0.0;
  float t = dot(c - o, n) / dn;
  if (t <= 0.0) return 0.0;
  vec3 h = o + d * t - c;
  vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), n)), v = cross(n, u);
  vec2 q = abs(vec2(dot(h, u), dot(h, v))) / hs;
  vec2 e = smoothstep(vec2(1.0), vec2(1.0 - soft), q);
  return e.x * e.y * mix(0.72, 1.0, exp(-dot(q, q)));
}
vec3 heatSrc(vec3 o, vec3 d) {
  // раскалённое пятно контакта внизу слева: только для слоя жара
  vec3 c = vec3(-60.0, -352.0, 60.0);
  vec3 oc = o - c; float b = dot(oc, d), q = dot(oc, oc) - 42.0 * 42.0;
  float D = b * b - q;
  float s = (D > 0.0 && -b > 0.0) ? 26.0 : 0.0;
  // светится и дым рядом
  float g = exp(-sq(length(cross(oc, d)) / 120.0)) * step(0.0, -b) * 2.2;
  return vec3(s + g);
}
vec3 studio(vec3 o, vec3 d) {
  if (uMode == 2) return heatSrc(o, d);
  vec3 T = vec3(0.0);
  // зал: спереди темно, сверху чуть светлее
  float up = d.y * 0.5 + 0.5;
  vec3 col = mix(vec3(0.045), vec3(0.075, 0.076, 0.079), up);
  // белый фон позади колеса
  col = mix(col, vec3(0.92, 0.92, 0.915), smoothstep(0.05, -0.45, d.z));
  // светлый пол: рядом с колесом темнее
  if (d.y < -0.002) {
    float t = (-RT - 2.0 - o.y) / d.y;
    if (t > 0.0) {
      vec3 h = o + d * t;
      float far = length(h.xz * vec2(1.0, 0.9));
      float occ = 1.0 - 0.75 * exp(-sq(length(h.xz / vec2(300.0, 190.0))));
      float fall = exp(-max(h.z, 0.0) / 650.0) * 0.80 + 0.05;
      col = mix(col, vec3(0.80, 0.80, 0.79) * occ * fall, smoothstep(5200.0, 2400.0, far));
    }
  }
  // большой софтбокс сверху слева, перед колесом
  col += vec3(1.0, 0.985, 0.96) * 7.6 * box(o, d, vec3(160.0, 1330.0, 1260.0), T, vec2(1500.0, 560.0), 0.22);
  // узкая вертикальная полоса слева: длинный блик на спицах и закраине
  col += vec3(0.95, 0.975, 1.0) * 5.0 * box(o, d, vec3(-1650.0, 60.0, 760.0), T, vec2(190.0, 900.0), 0.3);
  // слабый контровой справа
  col += vec3(0.97, 0.985, 1.0) * 3.4 * box(o, d, vec3(1500.0, 420.0, 380.0), T, vec2(230.0, 820.0), 0.35);
  // панель справа спереди: градиент на вогнутых спицах левой половины
  col += vec3(0.98, 0.99, 1.0) * 5.2 * box(o, d, vec3(1180.0, 300.0, 1330.0), T, vec2(300.0, 820.0), 0.6);
  // отсвет у камеры: чтобы плоская ступица не проваливалась в чёрное
  col += vec3(0.9) * 0.85 * box(o, d, vec3(-160.0, 460.0, 1950.0), T, vec2(760.0, 460.0), 0.9);
  return col;
}

// ---------- отражение света ----------
struct Mat { vec3 base; float metal; float ax; float ay; vec3 tan; float coat; float coatR; vec3 n; vec3 nc; float f0; };

vec3 sampleVNDF(vec3 V, float ax, float ay, vec2 u) {
  vec3 Vh = normalize(vec3(ax * V.x, ay * V.y, V.z));
  float phi = 2.0 * PI * u.x;
  float z = (1.0 - u.y) * (1.0 + Vh.z) - Vh.z;
  float s = sqrt(clamp(1.0 - z * z, 0.0, 1.0));
  vec3 h = vec3(s * cos(phi), s * sin(phi), z) + Vh;
  return normalize(vec3(ax * h.x, ay * h.y, max(0.0, h.z)));
}
float lambdaG(vec3 v, float ax, float ay) { return (-1.0 + sqrt(1.0 + (ax * ax * v.x * v.x + ay * ay * v.y * v.y) / max(v.z * v.z, 1e-6))) * 0.5; }

Mat shadeMat(int id, vec3 pw, vec3 n, vec4 xi) {
  vec3 p = pw; p.xy = rot(-uPhi) * pw.xy;
  float r = length(p.xy);
  vec3 radial = vec3(pw.xy / max(length(pw.xy), 1e-3), 0.0);
  vec3 tang = normalize(cross(vec3(0.0, 0.0, 1.0), radial) + 1e-5);
  Mat m; m.n = n; m.nc = n; m.tan = tang; m.metal = 0.0; m.coat = 0.0; m.coatR = 0.03; m.f0 = 0.04; m.ax = m.ay = 0.3; m.base = vec3(0.5);
  if (id == M_RUBBER) {
    float mott = fbm(p * 0.02), fine = fbm(p * 0.35);
    float dust = smoothstep(0.35, 0.85, mott * 0.8 + fine * 0.25);
    m.base = mix(vec3(0.022, 0.022, 0.023), vec3(0.050, 0.049, 0.047), dust);
    float ro = mix(0.36, 0.56, dust) + 0.1 * (fine - 0.5);
    m.ax = m.ay = ro * ro + 0.05;
    m.f0 = 0.045;
    // мелкая зернистость резины
    vec3 g = vec3(vnoise(p * 2.3), vnoise(p * 2.3 + 31.0), vnoise(p * 2.3 + 77.0)) - 0.5;
    m.n = normalize(n + g * 0.07);
  } else if (id == M_MACH) {
    // алмазная проточка: следы резца идут по кругу, поэтому блик вытянут поперёк них
    m.metal = 1.0; m.base = vec3(0.86, 0.865, 0.87);
    m.ax = 0.045; m.ay = 0.16;           // вдоль круга гладко, поперёк шире
    float line = (h31(vec3(floor(r * 3.1), 3.0, 1.0)) - 0.5) + (h31(vec3(floor(r * 1.05), 9.0, 2.0)) - 0.5) * 0.7;
    m.n = normalize(n + radial * line * 0.068);
    m.coat = 1.0; m.coatR = 0.035;
  } else if (id == M_PAINT || id == M_BARREL) {
    // графитовый металлик под лаком
    float fl = id == M_BARREL ? 0.5 : vnoise(p * 6.0);
    m.metal = 1.0; m.base = (id == M_PAINT ? vec3(0.150, 0.153, 0.158) : vec3(0.30, 0.305, 0.31)) * (0.85 + 0.3 * fl);
    float d = id == M_BARREL ? 0.36 : 0.32;
    m.ax = m.ay = d;
    m.coat = 1.0; m.coatR = id == M_BARREL ? 0.12 : 0.045;
    // шагрень лака
    vec3 g = vec3(vnoise(p * 0.55), vnoise(p * 0.55 + 31.0), vnoise(p * 0.55 + 77.0)) - 0.5;
    m.nc = normalize(n + g * 0.022);
  } else if (id == M_ROTOR) {
    // чугун после колодок: круговая шлифовка, тонкие дорожки разного тона
    float track = h31(vec3(floor(r * 2.6), 5.0, 4.0)) * 0.55 + h31(vec3(floor(r * 0.55), 6.0, 4.0)) * 0.45;
    m.metal = 1.0;
    m.base = mix(vec3(0.36, 0.355, 0.345), vec3(0.66, 0.655, 0.645), track);
    float inrun = smoothstep(127.0, 131.0, r) * smoothstep(184.5, 181.0, r);
    m.base *= mix(0.55, 1.0, inrun);
    m.ax = 0.075; m.ay = 0.38;
    m.n = normalize(n + radial * (h31(vec3(floor(r * 4.0), 1.0, 8.0)) - 0.5) * 0.12);
    if (n.z < 0.7 || pw.z < 3.0) { m.base = vec3(0.13, 0.125, 0.12); m.ax = m.ay = 0.45; m.n = n; }
  } else if (id == M_HAT) {
    m.base = vec3(0.050); m.ax = m.ay = 0.34; m.f0 = 0.045;
    m.n = normalize(n + (vec3(vnoise(p * 1.9), vnoise(p * 1.9 + 31.0), vnoise(p * 1.9 + 77.0)) - 0.5) * 0.18);
  } else if (id == M_CAL) {
    m.base = vec3(0.86, 0.135, 0.018); m.ax = m.ay = 0.30; m.f0 = 0.04;
    m.coat = 1.0; m.coatR = 0.055;
    vec3 g = vec3(vnoise(pw * 0.4), vnoise(pw * 0.4 + 31.0), vnoise(pw * 0.4 + 77.0)) - 0.5;
    m.nc = normalize(n + g * 0.03);
  } else if (id == M_LUG) {
    m.metal = 1.0; m.base = vec3(0.50, 0.505, 0.515); m.ax = m.ay = 0.10;
  } else if (id == M_PIN) {
    m.metal = 1.0; m.base = vec3(0.58, 0.57, 0.55); m.ax = m.ay = 0.16;
  } else if (id == M_BACK) {
    m.base = vec3(0.022); m.ax = m.ay = 0.5; m.f0 = 0.03;
  } else if (id == M_CAP) {
    m.base = vec3(0.020); m.ax = m.ay = 0.3; m.coat = 1.0; m.coatR = 0.03;
  } else if (id == M_INLAY) {
    m.base = vec3(0.86, 0.86, 0.85); m.ax = m.ay = 0.25;   // белая эмаль: светлая при любом свете
  } else if (id == M_CHROME) {
    m.metal = 1.0; m.base = vec3(0.80, 0.805, 0.815); m.ax = m.ay = 0.055;
  } else if (id == M_VALVE) {
    m.base = vec3(0.028); m.ax = m.ay = 0.3;
  }
  return m;
}

float hitT; int hitM;
bool march(vec3 o, vec3 d, float t0, bool primary) {
  float t = t0;
  gSkipSpokes = (primary && uSpokes == 0) ? 1 : 0;
  hitM = -1;
  for (int i = min(uFrame, 0); i < 190; i++) {
    vec3 p = o + d * t;
    // вышли за габарит колеса — дальше только студия
    if ((p.z > 134.0 && d.z >= 0.0) || (p.z < -134.0 && d.z <= 0.0) || dot(p.xy, p.xy) > 130000.0) { gSkipSpokes = 0; return false; }
    vec2 h = map(p);
    float eps = 0.02 + 0.00006 * t * (primary ? 1.0 : 6.0);
    if (h.x < eps) { hitT = t; hitM = int(h.y + 0.5); gSkipSpokes = 0; return true; }
    t += h.x * 0.82;
  }
  gSkipSpokes = 0;
  // шаги кончились у скользящей поверхности: считаем попаданием
  hitT = t; vec2 h = map(o + d * t); hitM = int(h.y + 0.5);
  return h.x < 1.0;
}

void main() {
  vec2 px = gl_FragCoord.xy + uTileOff;
  seed = uvec4(uvec2(px), uint(uFrame) * 7919u + 17u, uint(uMode) + 3u);
  vec4 j = rnd4();
  // гауссов фильтр пикселя: мягче и ближе к снимку, чем квадрат
  vec2 g = 0.42 * sqrt(-2.0 * log(max(j.x, 1e-6))) * vec2(cos(2.0 * PI * j.y), sin(2.0 * PI * j.y));
  vec2 uv = ((px + clamp(g, -1.2, 1.2)) / uRes * 2.0 - 1.0) * (510.0 / 500.0) * FRAME;
  // объектив: резкость на лицевой грани спиц, лёгкое размытие глубже
  vec4 l = rnd4();
  vec2 lens = 11.0 * sqrt(l.x) * vec2(cos(2.0 * PI * l.y), sin(2.0 * PI * l.y));
  float zfoc = 84.0;
  vec3 foc = vec3(uv * (CAM - zfoc) / CAM, zfoc);
  vec3 o = vec3(lens, CAM), d = normalize(foc - o);

  if (uBands == 1) {
    float k = length((px / uRes) * 2.0 - 1.0);
    if (!(k < 0.10 || (k > 0.60 && k < 0.72) || (k > 0.845 && k < 0.935))) { outColor = vec4(0.0); return; }
  }
  float t = (CAM - 134.0) / -d.z;
  vec3 thr = vec3(1.0), rad = vec3(0.0);
  float alpha = 1.0;
  for (int b = min(uFrame, 0); b < 7; b++) {
    if (!march(o, d, t, b == 0)) {
      if (b == 0) { alpha = 0.0; break; }
      vec3 e = studio(o + d * hitT * 0.0, d);
      rad += thr * min(e, vec3(b > 1 ? 9.0 : 60.0));
      break;
    }
    vec3 p = o + d * hitT;
    int id = hitM;
    if (uMode == 1) {
      // маска «спереди суппорта» и маска точёного металла
      bool front = id == M_MACH || id == M_PAINT || id == M_LUG || id == M_CAP || id == M_CHROME || id == M_INLAY || (id == M_VALVE) || (id == M_RUBBER);
      rad = vec3(front ? 1.0 : 0.0, id == M_MACH ? 1.0 : 0.0, id == M_CAL || (id == M_LUG && p.z < 34.0 && length(p.xy) > 110.0 && uCaliper == 1) || (id == M_PIN && uSpokes == 0 && uCaliper == 1 && caliper(p).x < 0.2) || (id == M_HAT && uCaliper == 1 && caliper(p).x < 0.2) ? 1.0 : 0.0);
      break;
    }
    vec3 n = normalAt(p, id == M_RUBBER ? 0.22 : 0.12);
    if (dot(n, d) > 0.0) n = normalize(n - 1.02 * dot(n, d) * d);
    vec4 xi = rnd4(), xj = rnd4();
    Mat m = shadeMat(id, p, n, xi);
    vec3 V = -d;
    vec3 nd; bool ok = true;
    // лак: зеркальный слой сверху
    float cc = clamp(dot(m.nc, V), 0.0, 1.0);
    float Fc = m.coat * (0.04 + 0.96 * pow(1.0 - cc, 5.0));
    float pc = m.coat > 0.0 ? clamp(Fc * 1.6, 0.18, 0.9) : 0.0;
    if (xi.x < pc) {
      vec3 T = normalize(cross(abs(m.nc.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0), m.nc)), B = cross(m.nc, T);
      vec3 Vl = vec3(dot(V, T), dot(V, B), max(dot(V, m.nc), 0.01));
      vec3 h = sampleVNDF(Vl, m.coatR, m.coatR, xj.xy);
      vec3 L = reflect(-Vl, h);
      ok = L.z > 0.0;
      float F = m.coat * (0.04 + 0.96 * pow(1.0 - max(dot(Vl, h), 0.0), 5.0));
      thr *= F / pc;
      nd = T * L.x + B * L.y + m.nc * L.z;
    } else {
      thr *= (1.0 - Fc) / (1.0 - pc);
      vec3 T = normalize(m.tan - m.n * dot(m.tan, m.n)), B = cross(m.n, T);
      vec3 Vl = vec3(dot(V, T), dot(V, B), max(dot(V, m.n), 0.01));
      vec3 F0 = mix(vec3(m.f0), m.base, m.metal);
      float Fr = m.f0 + (1.0 - m.f0) * pow(1.0 - Vl.z, 5.0);
      float ps = m.metal > 0.5 ? 1.0 : clamp(Fr * 1.5, 0.25, 0.85);
      if (xi.y < ps) {
        vec3 h = sampleVNDF(Vl, m.ax, m.ay, xj.xy);
        vec3 L = reflect(-Vl, h);
        ok = L.z > 0.0;
        vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(Vl, h), 0.0), 5.0);
        float lv = lambdaG(Vl, m.ax, m.ay), ll = lambdaG(L, m.ax, m.ay);
        thr *= F * (1.0 + lv) / (1.0 + lv + ll) / ps;
        nd = T * L.x + B * L.y + m.n * L.z;
      } else {
        float ph = 2.0 * PI * xj.x, sr = sqrt(xj.y);
        nd = T * (sr * cos(ph)) + B * (sr * sin(ph)) + m.n * sqrt(1.0 - xj.y);
        thr *= m.base * (1.0 - Fr) / (1.0 - ps);
      }
    }
    if (!ok || dot(nd, n) <= 0.0) break;
    o = p + n * 0.12; d = normalize(nd); t = 0.03;
    float q = max(thr.r, max(thr.g, thr.b));
    if (q < 0.004) break;
    if (b > 2) { float k = clamp(q, 0.1, 0.95); if (xj.z > k) break; thr /= k; }
  }
  if (any(isnan(rad)) || any(isinf(rad))) rad = vec3(0.0);
  outColor = vec4(rad * alpha, alpha);
}
