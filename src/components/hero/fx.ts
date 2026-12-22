import stillSrc from '../../assets/wheel/wheel.webp';
import { motionPaused, onMotionChange } from '../../lib/motion';
import { MAX_GUARDS, type Guards } from './gl';
import { createSmoke, type Smoke } from './smoke';
import { createSparks } from './sparks';
import { createWheel, type WheelGl } from './wheelGl';

/**
 * Дирижёр первого экрана: колесо, дым и искры живут по одним часам.
 * Машина едет вправо: колесо крутится по часовой стрелке, низ шины бросает дым и искры влево.
 * При прокрутке колесо раскручивается, дым гуще и быстрее, искры летят очередями.
 *
 * Вне экрана и на паузе всё стоит; при «уменьшить движение» — один готовый кадр.
 * На слабой видеокарте падает чёткость дыма и колеса, потом дым обновляется реже, но не замирает никогда. При экономии трафика дыма нет.
 */

const TAU = Math.PI * 2;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const saveData = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
const idle = () => new Promise<void>((ok) => ('requestIdleCallback' in window ? requestIdleCallback(() => ok(), { timeout: 500 }) : setTimeout(ok, 60)));

export type Stage = { root: HTMLElement; smoke: HTMLCanvasElement; sparks: HTMLCanvasElement };

export function startFx({ root, smoke: smokeCv, sparks: sparksCv }: Stage): () => void {
  // Внешний блок колеса: у него нет анимации появления, поэтому место шины известно сразу и точно
  const wheelEl = root.querySelector<HTMLElement>('[data-wheel]')!;
  const wheelCv = wheelEl.querySelector<HTMLCanvasElement>('canvas')!;
  const hotEl = wheelEl.querySelector<HTMLElement>('[data-wheel-hot]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lean = saveData();

  let wheel: WheelGl | null = null;
  let smoke: Smoke | null = null;
  const sparks = createSparks(sparksCv);

  let w = 0, h = 0, top = 0, mobile = false, low = 0, key = '';
  const guards: Guards = { rects: new Float32Array(MAX_GUARDS * 4), n: 0, soft: 80 };

  let headAt = 0, headH = 0;
  const headGuard = () => { const y = Math.max(0, scrollY - top); guards.rects.set([0, y - 9, w, y + headH], headAt); };

  /** Осевая линия шлейфа: от пятна контакта влево по низу, вверх по левому краю, обратно к шапке */
  const N = 200;
  const buildPath = (ex: number, ey: number) => {
    const path = new Float32Array((N + 1) * 2);
    const [cx, cy, rx, ry] = mobile ? [w * 0.5, h * 0.5, w * 0.47, h * 0.43] : [w * 0.38, h * 0.53, w * 0.355, h * 0.41];
    const th0 = Math.atan2((ey - cy) / ry, (ex - cx) / rx), sweep = (300 / 360) * TAU;
    let len = 0;
    for (let i = 0; i <= N; i++) {
      const p = i / N, th = th0 + p * sweep;
      // лёгкая волна, чтобы ось не была идеальным эллипсом
      const k = 1 + Math.sin(th * 2.3 + 0.7) * 0.035;
      // у шины дым прижат к земле и бьёт почти прямо назад
      const grip = 1 - smooth(0, 0.17, p);
      const x = (cx + Math.cos(th) * rx * k) * (1 - grip) + (ex - p * rx * 2.4) * grip;
      const y = (cy + Math.sin(th) * ry * k) * (1 - grip) + (ey - p * 30) * grip;
      path[i * 2] = x;
      path[i * 2 + 1] = y;
      if (i) len += Math.hypot(x - path[i * 2 - 2], y - path[i * 2 - 1]);
    }
    return { path, len };
  };

  const layout = () => {
    const r = root.getBoundingClientRect();
    w = r.width;
    top = r.top + scrollY;
    h = r.height;
    if (!w || !h) return;
    mobile = w < 700 || h > w * 1.1; // телефон или вертикальный планшет: колесо внизу
    const els = [...root.querySelectorAll<HTMLElement>('[data-fx-guard]')].slice(0, MAX_GUARDS - 1).map((el) => el.getBoundingClientRect());
    guards.rects.fill(0);
    els.forEach((b, i) => guards.rects.set([b.left - r.left, b.top - r.top, b.right - r.left, b.bottom - r.top], i * 4));
    // шапка лежит поверх колеса и едет вместе с прокруткой: под её ссылками тоже светло
    headAt = els.length * 4;
    headH = (document.querySelector('header')?.offsetHeight ?? 0) * 0.72;
    headGuard();
    guards.n = els.length + 1;
    guards.soft = mobile ? Math.min(90, Math.max(40, w * 0.1)) : 70;

    const b = wheelEl.getBoundingClientRect();
    const half = b.width / 2, wx = b.left - r.left + half, wy = b.top - r.top + half, R = half * 0.981;
    // пятно контакта: низ шины, чуть позади оси
    const kx = wx - R * 0.17, ky = Math.min(wy + half * 0.968, h - 4);
    const scale = [1, 0.62, 0.5][low];
    const k = [w, h, wx, wy, half, low, devicePixelRatio, ...guards.rects.subarray(0, headAt)].map(Math.round).join();
    if (k === key) return;
    key = k;
    // сила колеса и дыма — в index.css
    const css = getComputedStyle(root);
    const strength = parseFloat(css.getPropertyValue('--wheel-strength')) || 0.5;
    const smokeStrength = parseFloat(css.getPropertyValue('--smoke-strength')) || 0.7;
    wheel?.layout({ size: b.width, midX: wx, midY: wy, heroW: w, heroH: h, mobile, strength, scale: low ? 0.7 : 1 });
    sparks.layout({ w, h, x: kx, y: ky, unit: mobile ? 0.62 : Math.min(1.25, R / 420), mobile });
    const H = Math.min(h, w * 0.9);
    const w0 = H * (mobile ? 0.05 : 0.055);
    smoke?.layout({
      ...buildPath(kx + R * 0.02, ky - w0 * 0.55), w, h, mobile, scale, strength: smokeStrength, guards, w0, w1: H * (mobile ? 0.15 : 0.165), wheel: [wx, wy, R], hot: [kx - R * 0.02, ky - R * 0.02], floor: ky + R * 0.02,
    });
  };

  // угол — против часовой, как в математике; колесо едет вправо, значит угол убывает
  let angle = 0.2, lastY = scrollY, speed = 0, span = 0, skip = 0;
  const step = (dt: number) => {
    const y = scrollY;
    const v = Math.min(3, Math.abs(y - lastY) / Math.max(dt, 0.001) / 900);
    lastY = y;
    speed += (v - speed) * Math.min(1, dt * (v > speed ? 6 : 1.4));
    const turn = dt * (0.21 + speed * 5.6);
    angle = (angle - turn) % TAU;
    span = turn * 0.6; // выдержка — чуть больше половины кадра
    sparks.step(dt, Math.min(1.6, speed));
    smoke?.step(dt, Math.min(1, speed));
  };
  const draw = (all = false) => {
    headGuard();
    const boost = Math.min(1, speed), heat = 0.34 + boost * 0.4 + sparks.glow * 0.6;
    wheel?.draw({ angle, span, heat: heat * 0.85, guards });
    // На телефоне дым обновляем через кадр: глаз не замечает, а видеокарта греется вдвое меньше. На слабой — раз в три
    const every = low === 2 ? 3 : mobile ? 2 : 1;
    if (smoke && (all || ++skip % every === 0)) smoke.draw(heat);
    sparks.draw();
    if (hotEl) hotEl.style.opacity = Math.min(1, heat).toFixed(2);
  };

  // Раз в 30 кадров смотрим обычный кадр (середину ряда, а не среднее): одиночные подвисания и притормаживание
  // вкладки браузером — не слабая видеокарта. Долго — меньше точек; стало стабильно легко — один раз пробуем вернуть.
  const gaps: number[] = [];
  let easy = 0, retried = false;
  const watch = (gap: number) => {
    if (gaps.push(gap) < 30) return;
    const mid = gaps.sort((x, y) => x - y)[15];
    gaps.length = 0;
    easy = mid < 0.018 ? easy + 1 : 0;
    if (low < 2 && mid > (low ? 0.042 : 0.024)) { low++; layout(); }
    else if (low && easy >= 8 && !retried) { retried = true; easy = 0; low = 0; layout(); }
  };
  let raf = 0, last = 0, visible = true, alive = true;
  const loop = (now: number) => {
    const gap = (now - last) / 1000 || 0.016, dt = Math.min(0.05, gap);
    last = now;
    if (smoke) watch(gap);
    step(dt);
    draw();
    if (visible && !motionPaused()) raf = requestAnimationFrame(loop);
  };
  const start = () => {
    cancelAnimationFrame(raf);
    if (alive && !reduce && visible && !motionPaused()) { last = performance.now(); raf = requestAnimationFrame(loop); }
  };
  const still = () => { layout(); draw(true); };

  /** Обычный снимок на месте колеса: без WebGL или пока видеокарта сбросила холст */
  let img: HTMLImageElement | null = null;
  const photo = (on: boolean) => {
    if (on && !img && alive) {
      img = new Image();
      img.alt = '';
      img.className = 'wheel-still';
      img.src = stillSrc;
      wheelCv.after(img);
    }
    if (!on) { img?.remove(); img = null; }
  };

  const boot = async () => {
    layout();
    // Телефону (и лёжа) и при экономии трафика — малый атлас: 58 КБ вместо 163, на его экране разницы не видно
    const phone = Math.min(innerWidth, innerHeight) < 600;
    wheel = await createWheel(wheelCv, !lean && !phone, photo);
    if (!alive) return wheel?.dispose();
    if (!wheel) photo(true);
    wheelEl.dataset.on = '';
    key = '';
    for (let i = 0; i < 24; i++) sparks.step(1 / 30, 0.25);
    still();
    start();
    if (lean) return;
    await idle();
    if (!alive) return;
    smoke = await createSmoke(smokeCv);
    if (!alive) return smoke?.dispose();
    key = '';
    layout();
    smoke?.warm();
    draw(true);
    smokeCv.dataset.on = '';
  };
  void boot();

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    lastY = scrollY;
    gaps.length = 0;
    start();
  });
  io.observe(root);
  const offMotion = onMotionChange(start);
  let rt = 0;
  const ro = new ResizeObserver(() => {
    clearTimeout(rt);
    rt = window.setTimeout(still, 60);
  });
  ro.observe(root);
  // Пересчитать, когда догрузятся шрифты и закончится появление текста: до этого его размеры ещё меняются
  const again = () => { if (alive) still(); };
  document.fonts?.ready.then(again);
  const settle = window.setTimeout(again, 1500);
  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    clearTimeout(rt);
    clearTimeout(settle);
    offMotion();
    io.disconnect();
    ro.disconnect();
    wheel?.dispose();
    smoke?.dispose();
    photo(false);
  };
}
