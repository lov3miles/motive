/**
 * Запуск трассировщика в Chrome без окна: сцена из scene.glsl считается на видеокарте плитками,
 * готовые кадры (линейный свет, float32 RGBA) приходят сюда через локальный сервер.
 */
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

const page = () => {
  const W = {};
  window.W = W;
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_float_blend');
  gl.getExtension('OES_texture_float_linear');
  const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  };
  let prog, U;
  W.init = async (src) => {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, src));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link ' + gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    U = (n) => gl.getUniformLocation(prog, n);
    // Рельефы букв: белым по чёрному с лёгким размытием, чтобы у краёв была фаска
    await document.fonts.load('900 100px Relief');
    const relief = (w, h, draw) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const x = c.getContext('2d');
      x.fillStyle = '#000';
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff';
      x.strokeStyle = '#fff';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      draw(x, w, h);
      return c;
    };
    const tex = (unit, c, name, wrap) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(U(name), unit);
    };
    W.relief = { relief, tex };
    // Полоса 2π·297 × 19 мм, 6 точек на мм
    const band = relief(11200, 114, (x, w, h) => {
      x.filter = 'blur(1.6px)';
      const put = (txt, at, size, sp, weight = 900) => {
        x.font = `${weight} ${size}px Relief`;
        x.letterSpacing = sp + 'px';
        x.fillText(txt, w * at, h * 0.53);
      };
      // Два повтора через половину окружности, как на настоящих шинах. Марка — наша, размер условный
      for (const o of [0, 0.5]) {
        put('MOTIVE', 0.25 + o, 98, 26);
        put('255/35 R20', 0.118 + o, 46, 5, 700);
        put('97Y', 0.166 + o, 46, 5, 700);
        put('TUBELESS', 0.352 + o, 34, 8, 700);
        put('ROTATION', 0.418 + o, 34, 8, 700);
        x.beginPath();
        const ax = w * (0.452 + o), ay = h * 0.5;
        x.moveTo(ax - 40, ay - 8); x.lineTo(ax + 14, ay - 8); x.lineTo(ax + 14, ay - 24); x.lineTo(ax + 48, ay); x.lineTo(ax + 14, ay + 24); x.lineTo(ax + 14, ay + 8); x.lineTo(ax - 40, ay + 8);
        x.fill();
        put('OUTSIDE', 0.02 + o, 34, 8, 700);
      }
    });
    tex(0, band, 'uText', gl.REPEAT);
    // Знак на колпачке — светлая вставка вровень с чёрным: читается и в 50 точек шириной
    const cap = relief(1800, 1800, (x, w) => {
      x.filter = 'blur(2px)';
      x.font = '900 372px Relief';
      x.letterSpacing = '-6px';
      x.fillText('MOTIVE', w / 2 - 3, w / 2);
    });
    tex(1, cap, 'uCap', gl.CLAMP_TO_EDGE);
  };
  const wait = () => new Promise((res) => {
    const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const f = () => (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED ? setTimeout(f, 1) : (gl.deleteSync(s), res()));
    f();
  });
  W.render = async ({ size, crop, spp = 64, phi = 0, unique = 1, caliper = 1, spokes = 1, mode = 0, seed = 0, bands = 0 }) => {
    const [cx, cy, cw, ch] = crop ?? [0, 0, size, size];
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, cw, ch);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.enable(gl.SCISSOR_TEST);
    gl.uniform2f(U('uRes'), size, size);
    gl.uniform2f(U('uTileOff'), cx, size - cy - ch);
    gl.uniform1f(U('uPhi'), phi);
    gl.uniform1i(U('uUnique'), unique);
    gl.uniform1i(U('uCaliper'), caliper);
    gl.uniform1i(U('uSpokes'), spokes);
    gl.uniform1i(U('uMode'), mode);
    gl.uniform1i(U('uBands'), bands);
    const T = 256;
    const t0 = performance.now();
    for (let y = 0; y < ch; y += T) for (let x = 0; x < cw; x += T) {
      gl.scissor(x, y, T, T);
      for (let s = 0; s < spp; s++) {
        gl.uniform1i(U('uFrame'), seed + s + 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (s % 4 === 3) await wait();
      }
      await wait();
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    const px = new Float32Array(cw * ch * 4);
    gl.readPixels(0, 0, cw, ch, gl.RGBA, gl.FLOAT, px);
    const out = new Float32Array(px.length);
    for (let y = 0; y < ch; y++) out.set(px.subarray(y * cw * 4, (y + 1) * cw * 4), (ch - 1 - y) * cw * 4);
    for (let i = 0; i < out.length; i++) out[i] /= spp;
    gl.deleteTexture(t);
    gl.deleteFramebuffer(f);
    await fetch('/put', { method: 'POST', body: out.buffer });
    return { ms: performance.now() - t0, err: gl.getError() };
  };
};

export async function openTracer({ scene = here('./scene.glsl'), chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' } = {}) {
  let got;
  const font = here('../../node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2');
  const srv = http.createServer((q, r) => {
    if (q.url === '/put') {
      const b = [];
      q.on('data', (d) => b.push(d)).on('end', () => { got = Buffer.concat(b); r.end('ok'); });
    } else if (q.url === '/f.woff2') r.end(readFileSync(font));
    else r.setHeader('content-type', 'text/html').end('<style>@font-face{font-family:Relief;src:url(/f.woff2);font-weight:100 900}</style>');
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ executablePath: chrome });
  const p = await b.newPage();
  p.setDefaultTimeout(0);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  await p.evaluate(page);
  await p.evaluate((s) => window.W.init(s), readFileSync(scene, 'utf8'));
  return {
    /** Кадр: Float32Array RGBA, строка 0 — верх */
    async render(o) {
      const { ms, err } = await p.evaluate((x) => window.W.render(x), o);
      if (err) throw new Error('GL ' + err);
      const data = new Float32Array(got.buffer.slice(got.byteOffset, got.byteOffset + got.length));
      return { data, w: o.crop?.[2] ?? o.size, h: o.crop?.[3] ?? o.size, ms };
    },
    async close() { await b.close(); srv.close(); },
  };
}
