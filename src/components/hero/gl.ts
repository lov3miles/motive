/** Мелочи WebGL2, общие для колеса и дыма */

export type Uniforms = (name: string) => WebGLUniformLocation | null;

/**
 * Собирает программу, не занимая страницу: там, где браузер умеет, шейдер компилируется в стороне,
 * а мы раз в кадр спрашиваем, готов ли он.
 */
export async function program(gl: WebGL2RenderingContext, vert: string, frag: string): Promise<{ prog: WebGLProgram; u: Uniforms } | null> {
  const prog = gl.createProgram();
  if (!prog) return null;
  const parts = ([[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const).map(([type, src]) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, '#version 300 es\nprecision highp float;\nprecision highp sampler3D;\n' + src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
    return sh;
  });
  gl.linkProgram(prog);
  const par = gl.getExtension('KHR_parallel_shader_compile');
  if (par) {
    while (!gl.isContextLost() && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) await new Promise((ok) => setTimeout(ok, 16));
  }
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.warn(gl.getProgramInfoLog(prog), ...parts.map((s) => gl.getShaderInfoLog(s)));
    return null;
  }
  const memo: Record<string, WebGLUniformLocation | null> = {};
  return { prog, u: (n) => (memo[n] ??= gl.getUniformLocation(prog, n)) };
}

/** Прямоугольники текста, над которыми всё бледнеет: x0, y0, x1, y1 в css-пикселях первого экрана */
export const MAX_GUARDS = 6;
export type Guards = { rects: Float32Array; n: number; soft: number };

/** 1 — чистое место, 0 — под текстом */
export const GUARD_GLSL = `
uniform vec4 uGuard[${MAX_GUARDS}];
uniform int uGuardN;
uniform float uSoft;
float guardAt(vec2 px) {
  float g = 1.0;
  for (int i = 0; i < ${MAX_GUARDS}; i++) {
    if (i >= uGuardN) break;
    vec4 r = uGuard[i];
    vec2 d = max(max(r.xy - px, px - r.zw), 0.0);
    g = min(g, smoothstep(0.0, uSoft, length(d)));
  }
  return g;
}`;

export function setGuards(gl: WebGL2RenderingContext, u: Uniforms, g: Guards) {
  gl.uniform4fv(u('uGuard'), g.rects);
  gl.uniform1i(u('uGuardN'), g.n);
  gl.uniform1f(u('uSoft'), g.soft);
}

/** Треугольник на весь холст */
export function fullscreen(gl: WebGL2RenderingContext) {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return b;
}
