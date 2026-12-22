/**
 * Искры из-под шины. Летят очередями, а не ровной струйкой: шина то схватывает, то срывается.
 * Каждая искра остывает — от бело-жёлтой к оранжевой и тёмно-красной, — падает, отскакивает от земли,
 * некоторые рассыпаются на мелкие. След тем длиннее, чем она быстрее: это смаз, как на снимке с выдержкой.
 * Фон светлый, поэтому белая сердцевина лежит в оранжевом ореоле — иначе её не видно.
 */

type Spark = { x: number; y: number; vx: number; vy: number; hot: number; cool: number; w: number; ground: number; kids: number };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
// бело-жёлтый → янтарный → оранжевый → тёмно-красный
const RAMP = [[120, 18, 6], [196, 44, 10], [255, 98, 24], [255, 166, 62], [255, 226, 150], [255, 250, 232]];
const tint = (t: number) => {
  const f = Math.min(0.999, Math.max(0, t)) * (RAMP.length - 1), i = f | 0, k = f - i;
  return RAMP[i].map((v, c) => Math.round(v + (RAMP[i + 1][c] - v) * k)).join(',');
};

export function createSparks(cv: HTMLCanvasElement) {
  const ctx = cv.getContext('2d')!;
  const list: Spark[] = [];
  let x0 = 0, y0 = 0, unit = 1, max = 150, w = 0, h = 0;
  let wait = 0.3, left = 0, rate = 0, power = 0;
  let box: [number, number, number, number] | null = null;

  const emit = (boost: number) => {
    if (list.length >= max) return;
    // касательная к шине назад; редкие искры — выше и дальше остальных
    const up = Math.pow(Math.random(), 2.1) * 0.95 + 0.03;
    const sp = rnd(420, 1250) * (0.75 + boost * 0.65) * unit * (1 - up * 0.35);
    list.push({
      x: x0 + rnd(-16, 8) * unit, y: y0 - rnd(0, 5) * unit,
      vx: -Math.cos(up) * sp, vy: -Math.sin(up) * sp,
      hot: rnd(0.8, 1.1), cool: rnd(1.1, 3.2), w: rnd(0.7, 1.6), ground: y0 + rnd(-3, 9) * unit, kids: Math.random() < 0.13 ? 1 : 0,
    });
  };

  return {
    layout(o: { w: number; h: number; x: number; y: number; unit: number; mobile: boolean }) {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const W = Math.round(o.w * dpr), H = Math.round(o.h * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ({ x: x0, y: y0, unit, w, h } = o);
      max = o.mobile ? 90 : 170;
      box = [0, 0, w, h];
    },
    /** Сколько жара отдают искры прямо сейчас, 0…1: им подсвечены дым и шина */
    get glow() { return Math.min(1, power); },
    step(dt: number, boost: number) {
      if (left > 0) {
        left -= dt;
        rate += dt * rnd(0.4, 1.6) * (26 + boost * 190);
      } else if ((wait -= dt * (1 + boost * 9)) <= 0) {
        // следующая очередь: в покое короткая и редкая
        left = rnd(0.07, 0.24) * (1 + boost * 2.5);
        wait = rnd(0.35, 1.7);
        rate += rnd(1, 4);
      }
      while (rate >= 1) { rate -= 1; emit(boost); }
      let heat = 0;
      for (let i = list.length - 1; i >= 0; i--) {
        const s = list[i];
        s.hot -= s.cool * dt * (0.55 + 0.45 * s.hot);
        if (s.hot <= 0 || s.x < -60) { list.splice(i, 1); continue; }
        heat += s.hot;
        s.vy += 1500 * unit * dt;
        const drag = 1 - 1.5 * dt;
        s.vx *= drag;
        s.vy *= drag;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y > s.ground && s.vy > 0) {
          s.y = s.ground;
          s.vy *= -rnd(0.22, 0.5);
          s.vx *= rnd(0.55, 0.85);
          s.hot -= 0.07;
        }
        if (s.kids && s.hot < 0.72) {
          s.kids = 0;
          const n = 2 + ((Math.random() * 3) | 0);
          for (let k = 0; k < n && list.length < max; k++) {
            const a = rnd(0, Math.PI * 2), v = rnd(70, 260) * unit;
            list.push({ ...s, vx: s.vx * 0.55 + Math.cos(a) * v, vy: s.vy * 0.55 + Math.sin(a) * v, hot: rnd(0.75, 0.98), cool: rnd(2, 3.6), w: s.w * 0.62 });
          }
        }
      }
      power += (heat / 16 - power) * Math.min(1, dt * 9);
    },
    draw() {
      if (box) ctx.clearRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
      box = null;
      if (!list.length) return;
      let bx0 = w, by0 = h, bx1 = 0, by1 = 0;
      const line = (x: number, y: number, tx: number, ty: number, color: string, width: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      };
      for (const s of list) {
        const e = Math.min(1, s.hot * 2), dx = s.vx * 0.036, dy = s.vy * 0.036;
        // остывая, искра тоньше: крупинка догорает
        const wd = s.w * (0.45 + 0.6 * Math.min(1, s.hot));
        // ореол, остывший хвост, раскалённая голова
        line(s.x, s.y, s.x - dx * 0.6, s.y - dy * 0.6, `rgba(255,112,28,${(0.22 * e * s.hot).toFixed(3)})`, wd * 5);
        line(s.x, s.y, s.x - dx, s.y - dy, `rgba(${tint(s.hot * 0.55)},${(0.42 * e).toFixed(3)})`, wd * 0.8);
        line(s.x, s.y, s.x - dx * 0.55, s.y - dy * 0.55, `rgba(${tint(s.hot * 0.8)},${(0.9 * e).toFixed(3)})`, wd * 1.1);
        line(s.x, s.y, s.x - dx * 0.2, s.y - dy * 0.2, `rgba(${tint(s.hot + 0.1)},${e.toFixed(3)})`, wd * 1.1);
        bx0 = Math.min(bx0, s.x, s.x - dx); bx1 = Math.max(bx1, s.x, s.x - dx);
        by0 = Math.min(by0, s.y, s.y - dy); by1 = Math.max(by1, s.y, s.y - dy);
      }
      box = [bx0 - 12, by0 - 12, bx1 + 12, by1 + 12];
    },
  };
}
export type Sparks = ReturnType<typeof createSparks>;
