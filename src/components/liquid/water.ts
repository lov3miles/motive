/*! Liquid Navbar (Nimbus UI) by Guglielmo Giannattasio, MIT — https://21st.dev/@gughigug/components/liquid-glass-navbar */
import { motionPaused, onMotionChange } from '../../lib/motion';
import { fullscreen, program, type Uniforms } from '../hero/gl';

/**
 * Вода в стеклянном меню. Капля тянется к выбранному пункту, на длинном пути рвётся на брызги и сливается обратно.
 * Приходит отдельным файлом, когда страница уже готова; без WebGL пункт просто подсвечен стеклом (см. .liquid в index.css).
 * Успокоилась — кадры не рисуются: видеокарта занята, только пока что-то движется.
 */

const PAD = 14; // запас холста вокруг капсулы: тени и волны
const CALM = 2.5; // сколько секунд вода ещё колышется после последнего движения

const VERT = 'layout(location=0) in vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';
const FRAG = `out vec4 outColor;
uniform vec2 uRes;uniform float uDpr;uniform float uTime;uniform vec4 uPill;
uniform vec4 uBlob[6];uniform float uSy[6];uniform vec4 uRip[6];uniform vec3 uMouse;uniform float uDark;uniform float uAmb;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sdCap(vec2 p,vec4 B,float sy){p-=B.xy;p.y/=sy;p.x=max(abs(p.x)-B.z,0.);return(length(p)-B.w)*min(1.,sy);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float dropD(vec2 p){float d=1e4;for(int i=0;i<6;i++){if(uBlob[i].w>.5){d=smin(d,sdCap(p,uBlob[i],uSy[i]),13.);}}return d;}
float pillD(vec2 p){vec2 h=uPill.zw*.5;return sdRB(p-uPill.xy-h,h,h.y);}
float lens(float d,float w){float t=clamp(-d/w,0.,1.);return sqrt(1.-(1.-t)*(1.-t));}
float waves(vec2 p){float w=0.;
 for(int i=0;i<6;i++){vec4 R=uRip[i];if(R.w>0.){float x=length(p-R.xy)-R.z*240.;w+=R.w*exp(-R.z*1.7)*sin(x*.3)*exp(-x*x/700.);}}
 vec2 m=p-uMouse.xy;w+=uMouse.z*3.6*exp(-dot(m,m)/1000.);
 w+=uAmb*(sin(p.x*.05+uTime*1.2)*.45+sin(p.x*.13-uTime*.85+p.y*.2)*.25);return w;}
float H(vec2 p){float dp=pillD(p);return lens(dp,uPill.w*.36)*2.4+lens(dropD(p),11.)*7.5+waves(p)*smoothstep(0.,7.,-dp);}
float caus(vec2 p,float t){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.1+t),cos(q.x*1.3-t*.7))*.6;c+=1./(1.+16.*abs(sin(q.x)*sin(q.y)));}return c/3.;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
 float dp=pillD(p);float dd=dropD(p);
 float h0=H(p);vec3 n=normalize(vec3(h0-H(p+vec2(1.,0.)),h0-H(p+vec2(0.,1.)),1.));
 vec3 V=vec3(0.,0.,1.);
 float spec=pow(max(dot(reflect(-normalize(vec3(-.45,-.8,.85)),n),V),0.),70.);
 float spec2=pow(max(dot(reflect(-normalize(vec3(.6,.75,.7)),n),V),0.),22.)*.3;
 float fres=clamp((1.-n.z)*4.,0.,1.);
 vec3 irid=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+fres*.85+p.x*.0028+uTime*.035));
 float pm=smoothstep(1.,-1.,dp);float dm=smoothstep(1.,-1.,dd)*smoothstep(1.,-2.,dp);
 float sh=smoothstep(9.,-9.,dropD(p-vec2(0.,5.)))*(1.-dm)*pm*(.11+.07*uDark);
 vec3 c=vec3(.04)*sh;float a=sh;
 float pa=clamp(pm*(fres*.5+spec*.9+spec2),0.,1.);
 c=mix(vec3(1.),irid,.5*fres)*pa+c*(1.-pa);a=pa+a*(1.-pa);
 float th=lens(dd,11.);
 float cs=caus((p+n.xy*th*18.)*.085,uTime*.9);
 vec3 tint=mix(vec3(.97,.97,.96),vec3(.80,.80,.82),uDark);
 float rim=dm*(1.-smoothstep(0.,8.,-dd));
 float cres=dm*smoothstep(.12,.55,dot(n.xy,normalize(vec2(.55,.85))))*smoothstep(0.,3.,-dd);
 float body=.5+.5*clamp(-n.y*3.,-1.,1.);
 float da=dm*(.26+.14*body)*(1.-.35*uDark);vec3 dc=mix(tint,vec3(1.),body*.6);
 float la=rim*.22;vec3 lc=mix(vec3(.42,.42,.46),vec3(.7,.7,.75),uDark);dc=lc*la+dc*da*(1.-la);da=la+da*(1.-la);
 la=clamp(cres*.7+smoothstep(.6,1.,cs)*.28*th*dm,0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=clamp(dm*(spec*1.2+spec2*.5),0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=dm*smoothstep(-2.,0.,dd)*.4;dc=mix(vec3(1.),irid,.35)*la+dc*(1.-la);da=la+da*(1.-la);
 c=dc+c*(1.-da);a=da+a*(1.-da);
 outColor=vec4(c,a);
}`;

export type Water = {
  /** Перегнать каплю к пункту */
  move(el: HTMLElement): void;
  tone(dark: boolean): void;
  stop(): void;
};

type Body = { x: number; v: number };
type Drop = { x: number; y: number; vx: number; vy: number; r: number; k: number };
type Ripple = { x: number; y: number; age: number; amp: number };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function startWater(nav: HTMLElement, cv: HTMLCanvasElement): Water {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = () => reduced || motionPaused();

  let gl: WebGL2RenderingContext | null = null, u: Uniforms = () => null, ready = false, building = false, alive = true;
  let item: HTMLElement | null = null;
  let w = 0, h = 0, dark = 0, visible = true, raf = 0, last = 0, time = 0, calm = 0;

  // Две половины капли: первая тянется к цели, вторая догоняет
  const a: Body = { x: 0, v: 0 }, b: Body = { x: 0, v: 0 };
  let head = a, tail = b, lagUntil = 0, placed = false, moving = false, split = false;
  const goal = { x: 0, y: 0, half: 0, r: 21 };
  let half = 0;
  const squash = { s: 1, v: 0 };
  let drops: Drop[] = [], ripples: Ripple[] = [];
  const mouse = { x: 0, y: 0, s: 0, on: false };

  const build = async () => {
    if (building) return;
    building = true;
    gl = cv.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
    const made = gl && (await program(gl, VERT, FRAG));
    building = false;
    if (!alive || !gl || !made) return;
    gl.useProgram(made.prog);
    fullscreen(gl);
    u = made.u;
    ready = true;
    draw();
    nav.dataset.water = '';
    wake();
  };

  const draw = () => {
    if (!gl || !ready) return;
    const sep = Math.abs(a.x - b.x), thin = Math.min(sep / (2 * (half + goal.r) || 1), 1);
    const blobs = new Float32Array(24), sy = new Float32Array(6).fill(1), rip = new Float32Array(24);
    blobs.set([
      head.x, goal.y, half * (1 - 0.25 * thin), goal.r * (1 - 0.12 * thin),
      tail.x, goal.y, half * (1 - 0.8 * thin), goal.r * (1 - 0.5 * thin),
    ]);
    sy[0] = sy[1] = squash.s;
    drops.slice(0, 4).forEach((d, i) => blobs.set([d.x, d.y, 0, d.r], 8 + i * 4));
    ripples.slice(-6).forEach((p, i) => rip.set([p.x, p.y, p.age, p.amp], i * 4));
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(u('uRes'), w + PAD * 2, h + PAD * 2);
    gl.uniform1f(u('uDpr'), cv.width / (w + PAD * 2));
    gl.uniform1f(u('uTime'), time);
    gl.uniform4f(u('uPill'), PAD, PAD, w, h);
    gl.uniform4fv(u('uBlob'), blobs);
    gl.uniform1fv(u('uSy'), sy);
    gl.uniform4fv(u('uRip'), rip);
    gl.uniform3f(u('uMouse'), mouse.x, mouse.y, mouse.s);
    gl.uniform1f(u('uDark'), dark);
    gl.uniform1f(u('uAmb'), Math.min(1, calm)); // рябь затухает плавно
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const burst = () => {
    split = true;
    [0.3, 0.5, 0.72].forEach((t, j) => drops.push({
      x: tail.x + (head.x - tail.x) * t + (Math.random() - 0.5) * 6,
      y: goal.y + (Math.random() - 0.5) * 10,
      vx: (tail.v + head.v) * 0.45,
      vy: (Math.random() - 0.5) * 60,
      r: 5 + Math.random() * 3 - j * 0.5,
      k: 70 + Math.random() * 90,
    }));
  };

  const step = (dt: number, now: number) => {
    time += dt;
    calm = Math.max(0, calm - dt);
    half += (goal.half - half) * Math.min(1, dt * 12);
    let rest = Math.abs(goal.half - half) < 0.2;
    const lo = PAD + 3 + half + goal.r, hi = PAD + w - 3 - half - goal.r;
    for (const p of [head, tail]) {
      const lead = p === head, slow = !lead && now < lagUntil ? 0.08 : 1;
      p.v += ((lead ? 210 : 72) * (goal.x - p.x) - (lead ? 25 : 13) * p.v) * dt * slow;
      p.x += p.v * dt;
      if (p.x < lo || p.x > hi) {
        // ударилась о край капсулы: сплющивается и отскакивает
        squash.v -= Math.min(Math.abs(p.v), 900) * 0.0016;
        p.x = clamp(p.x, lo, Math.max(lo, hi));
        p.v *= -0.25;
      }
      if (Math.abs(goal.x - p.x) > 0.3 || Math.abs(p.v) > 3) rest = false;
    }
    squash.v += (280 * (1 - 0.2 * Math.min(Math.abs(head.v) / 1500, 1) - squash.s) - 9 * squash.v) * dt;
    squash.s += squash.v * dt;
    if (Math.abs(squash.s - 1) > 0.002 || Math.abs(squash.v) > 0.02) rest = false;

    const sep = Math.abs(a.x - b.x), r = goal.r * (1 - 0.3 * Math.min(sep / (2 * (goal.half + goal.r) || 1), 1));
    if (moving && !split && sep - 2 * goal.half - 2 * r > -6) burst();
    drops = drops.filter((d) => {
      d.vx += (d.k * (goal.x - d.x) - 9 * d.vx) * dt;
      d.vy += (90 * (goal.y - d.y) - 7 * d.vy) * dt;
      d.x = clamp(d.x + d.vx * dt, PAD + 8 + d.r, PAD + w - 8 - d.r);
      d.y = clamp(d.y + d.vy * dt, goal.y - goal.r + d.r, goal.y + goal.r - d.r);
      if (Math.abs(goal.x - d.x) < goal.half + goal.r * 0.5) d.r -= dt * 26;
      return d.r > 0.6;
    });
    if (moving && rest && !drops.length) {
      moving = false;
      ripples.push({ x: goal.x, y: goal.y, age: 0, amp: split ? 1.2 : 0.7 });
    }
    ripples = ripples.filter((p) => (p.age += dt) < 2.4);
    mouse.s += ((mouse.on ? 1 : 0) - mouse.s) * Math.min(1, dt * 7);
    return !moving && rest && !ripples.length && !calm && Math.abs((mouse.on ? 1 : 0) - mouse.s) < 0.01;
  };

  const loop = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    const asleep = step(dt, now);
    draw();
    raf = !asleep && visible && !still() ? requestAnimationFrame(loop) : 0;
  };
  /** Разбудить воду. При паузе и «уменьшить движение» капля сразу стоит на месте */
  const wake = () => {
    if (!alive || !ready) return;
    calm = CALM;
    if (still()) {
      a.x = b.x = goal.x; a.v = b.v = 0; half = goal.half; squash.s = 1; squash.v = 0;
      drops = []; ripples = []; moving = false; mouse.s = 0; calm = 0;
      draw();
    } else if (!raf && visible) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };

  const measure = () => {
    if (!item || !nav.offsetWidth) return; // меню скрыто на этой ширине: видеокарту не трогаем
    const resized = w !== nav.offsetWidth || h !== nav.offsetHeight;
    w = nav.offsetWidth;
    h = nav.offsetHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round((w + PAD * 2) * dpr), H = Math.round((h + PAD * 2) * dpr);
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
      cv.style.width = `${w + PAD * 2}px`;
      cv.style.height = `${h + PAD * 2}px`;
    }
    goal.r = item.offsetHeight / 2;
    goal.half = Math.max(0, item.offsetWidth / 2 - goal.r);
    goal.y = PAD + item.offsetTop + goal.r;
    const x = PAD + item.offsetLeft + item.offsetWidth / 2;
    if (!placed || resized) {
      a.x = b.x = x; a.v = b.v = 0; half = goal.half;
      placed = true;
    } else if (Math.abs(x - goal.x) > 0.5) {
      [head, tail] = Math.abs(x - a.x) <= Math.abs(x - b.x) ? [a, b] : [b, a];
      lagUntil = performance.now() + 70;
      moving = true;
      split = false;
    }
    goal.x = x;
    if (!ready) void build();
    else wake();
  };

  const at = (e: PointerEvent) => {
    const r = nav.getBoundingClientRect();
    return { x: e.clientX - r.left + PAD, y: e.clientY - r.top + PAD };
  };
  const over = (e: PointerEvent) => { if (e.pointerType === 'mouse') { Object.assign(mouse, at(e), { on: true }); wake(); } };
  const out = () => { mouse.on = false; wake(); };
  const tap = (e: PointerEvent) => { if (!still()) { ripples.push({ ...at(e), age: 0, amp: 0.8 }); wake(); } };
  nav.addEventListener('pointermove', over);
  nav.addEventListener('pointerleave', out);
  nav.addEventListener('pointerdown', tap);
  // Видеокарта сбросила холст: пока подсветка из CSS, потом собираем заново
  const lost = (e: Event) => { e.preventDefault(); ready = false; delete nav.dataset.water; };
  const back = () => void build();
  cv.addEventListener('webglcontextlost', lost);
  cv.addEventListener('webglcontextrestored', back);
  const ro = new ResizeObserver(measure);
  ro.observe(nav);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
  io.observe(nav);
  const offMotion = onMotionChange(wake);

  return {
    move(el) { item = el; measure(); },
    tone(d) { dark = d ? 1 : 0; wake(); },
    stop() {
      alive = false;
      cancelAnimationFrame(raf);
      nav.removeEventListener('pointermove', over);
      nav.removeEventListener('pointerleave', out);
      nav.removeEventListener('pointerdown', tap);
      cv.removeEventListener('webglcontextlost', lost);
      cv.removeEventListener('webglcontextrestored', back);
      ro.disconnect();
      io.disconnect();
      offMotion();
      delete nav.dataset.water;
    },
  };
}
