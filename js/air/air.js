/* Draws the air as fine lines with WebGL2. Each line is the recent path of one drifting point.
   Paths live in one small texture; every step writes a single new column, so almost nothing is sent to the graphics chip.
   It stops completely when no section needs it, when the window is hidden, and it draws one still picture for people who prefer no motion. */
import { FIELDS } from './field.js';
const LONG = 46, VS = `#version 300 es
precision highp float; uniform highp sampler2D path; uniform vec2 size; uniform float head, wide; uniform vec4 calm[3]; out float edge; out float glow; out float warm;
const int L = ${LONG};
vec4 at(int k) { int c = int(head) - k; return texelFetch(path, ivec2((c % L + L) % L, gl_InstanceID), 0); }
void main() {
  int k = gl_VertexID / 2; float side = float(gl_VertexID % 2) * 2. - 1.; vec4 p = at(k), a = at(max(k - 1, 0)), b = at(min(k + 1, L - 1));
  vec2 d = (a.xy - b.xy) * size.y; float len = length(d); vec2 n = len > .001 ? vec2(-d.y, d.x) / len : vec2(0.); float f = float(k) / float(L - 1);
  vec2 px = p.xy * size.y + n * side * (wide * .5 + 1.); edge = side * (wide * .5 + 1.); warm = p.z;
  glow = min(p.w, min(a.w, b.w)) * pow(1. - f, 1.15) * smoothstep(0., .06, f); if (len > size.y * .12) glow = 0.;
  for (int i = 0; i < 3; i++) { vec4 c = calm[i]; if (c.z > c.x) { vec2 q = max(max(c.xy - px, px - c.zw), 0.); glow *= mix(.2, 1., smoothstep(0., size.y * .1, length(q))); } }      // the air goes quiet behind text
  gl_Position = vec4(px.x / size.x * 2. - 1., 1. - px.y / size.y * 2., 0., 1.);
}`, FS = `#version 300 es
precision highp float; in float edge, glow, warm; uniform float wide, power; uniform vec3 cool, hot; out vec4 c;
void main() { float a = clamp(wide * .5 + .5 - abs(edge), 0., 1.) * glow * power; vec3 k = mix(cool, hot, smoothstep(.12, .88, warm)); c = vec4(k * a, a * .55); }`;

export class Air {
  constructor(canvas) {
    const gl = (this.gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' })); if (!gl) throw new Error('no WebGL2');
    this.c = canvas; this.small = Math.min(innerWidth, innerHeight) < 600; this.n = this.small ? 520 : 1250; this.power = 0; this.want = 0; this.name = 'room'; this.old = 'room'; this.mix = 1; this.k = 0; this.kTo = 0; this.time = 0; this.head = 0; this.last = 0; this.spare = 0; this.run = 0;
    this.o = { x: 1.4, y: 0.5, r: 0.2, others: [] }; this.wind = [0, 0, -9, -9]; this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = (this.p = gl.createProgram());
    gl.attachShader(p, make(gl.VERTEX_SHADER, VS)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getShaderInfoLog(gl.getAttachedShaders(p)[0]));
    gl.useProgram(p); this.u = Object.fromEntries(['size', 'head', 'wide', 'power', 'cool', 'hot', 'calm'].map(k => [k, gl.getUniformLocation(p, k)])); gl.bindVertexArray(gl.createVertexArray());
    this.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, LONG, this.n); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.pos = new Float32Array(this.n * 4); this.life = new Float32Array(this.n); this.size(); this.fill();
    addEventListener('resize', () => { this.size(); this.wake(); }); document.addEventListener('visibilitychange', () => this.wake());
    addEventListener('pointermove', e => { const y = e.clientY / innerHeight, x = e.clientX / innerHeight; this.wind[0] = Math.max(-0.5, Math.min(0.5, (x - this.wind[2]) * 5)); this.wind[1] = Math.max(-0.5, Math.min(0.5, (y - this.wind[3]) * 5)); if (this.wind[2] < -5) this.wind[0] = this.wind[1] = 0; this.wind[2] = x; this.wind[3] = y; }, { passive: true });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gone = true; canvas.style.visibility = 'hidden'; });
    this.anchor = () => null; this.quiet = () => [];
  }
  size() { const d = Math.min(devicePixelRatio || 1, 2); this.W = innerWidth / innerHeight; this.c.width = Math.round(innerWidth * d); this.c.height = Math.round(innerHeight * d); this.d = d; this.gl.viewport(0, 0, this.c.width, this.c.height); }
  drop(i, anywhere) {
    const p = this.pos, j = i * 4, street = this.name === 'street', far = this.name === 'home'; let x = Math.random() * this.W, y = Math.random();
    if (street && !anywhere && Math.random() < 0.8) x = -0.02 - Math.random() * 0.05; if (far && !anywhere) { if (Math.random() < 0.5) x = Math.random() < 0.5 ? -0.02 : this.W + 0.02; else y = Math.random() < 0.5 ? -0.02 : 1.02; }
    p[j] = x; p[j + 1] = y; p[j + 2] = 0; p[j + 3] = 0; this.life[i] = street || far ? 14 + Math.random() * 10 : 3 + Math.random() * 7;
  }
  fill() { for (let i = 0; i < this.n; i++) this.drop(i, true); for (let k = 0; k < LONG + 40; k++) this.step(1 / 60); }
  step(dt) {
    const { pos: p, life, o, W } = this, f = FIELDS[this.name], g = FIELDS[this.old], m = this.mix = Math.min(1, this.mix + dt / 1.1), e = m * m * (3 - 2 * m), wind = this.wind; this.time += dt; this.k += (this.kTo - this.k) * Math.min(1, dt * 5); wind[0] *= 0.94; wind[1] *= 0.94;
    const hits = this.name !== 'room' && this.name !== 'calm' && m > 0.6, hole = (o.r * (this.name === 'home' ? 0.5 : 0.3)) ** 2;
    for (let i = 0, j = 0; i < this.n; i++, j += 4) {
      const x = p[j], y = p[j + 1]; let [vx, vy, heat, show] = f(x, y, this.time, o, this.k, W);
      if (e < 1) { const b = g(x, y, this.time, o, this.k, W); vx = b[0] + (vx - b[0]) * e; vy = b[1] + (vy - b[1]) * e; heat = b[2] + (heat - b[2]) * e; show = b[3] + (show - b[3]) * e; }
      const ax = x - wind[2], ay = y - wind[3], a = Math.exp(-(ax * ax + ay * ay) * 34); p[j] = x + (vx + wind[0] * a) * dt; p[j + 1] = y + (vy + wind[1] * a) * dt;
      p[j + 2] += (heat - p[j + 2]) * Math.min(1, dt * 4); life[i] -= dt; const fade = life[i] < 0.8 ? Math.max(0, life[i] / 0.8) : 1; p[j + 3] = Math.min(p[j + 3] + dt * 1.3, show * fade);
      const dx = p[j] - o.x, dy = p[j + 1] - o.y, inside = hits && dx * dx + dy * dy < hole && (this.name === 'home' || this.k > 0.25);
      if (life[i] <= 0 || inside || p[j] > W + 0.12 || p[j] < -0.12 || p[j + 1] > 1.12 || p[j + 1] < -0.12) this.drop(i);
    }
    this.head = (this.head + 1) % LONG; const gl = this.gl; gl.texSubImage2D(gl.TEXTURE_2D, 0, this.head, 0, 1, this.n, gl.RGBA, gl.FLOAT, p);
  }
  draw() {
    const gl = this.gl, u = this.u, w = this.c.width, h = this.c.height; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (this.power < 0.004) return;
    gl.uniform2f(u.size, w, h); gl.uniform1f(u.head, this.head); gl.uniform1f(u.wide, Math.max(1, 1.05 * this.d)); gl.uniform1f(u.power, this.power); const q = this.quiet(), box = new Float32Array(12); q.forEach((b, i) => b.forEach((v, k) => { box[i * 4 + k] = v * this.d; })); gl.uniform4fv(u.calm, box); gl.uniform3f(u.cool, 0.38, 0.66, 0.80); gl.uniform3f(u.hot, 0.96, 0.52, 0.27);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, LONG * 2, this.n);
  }
  /* name of a field, or null to rest. k: how much the business draws in, for the street. */
  show(name, k) { if (k !== undefined) this.kTo = k; if (name && name !== this.name) { this.old = this.name; this.name = name; this.mix = this.power > 0.05 ? 0 : 1; if (name === 'street' && this.power < 0.05) { this.k = this.kTo; } } this.want = name ? 1 : 0; this.wake(); }
  wake() { if (this.run || this.gone || document.hidden || (!this.want && this.power < 0.004)) return; this.last = 0; this.run = requestAnimationFrame(t => this.loop(t)); }
  loop(t) {
    this.run = 0; if (document.hidden || this.gone) return; const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 1 / 60; this.last = t; const a = this.anchor(); if (a) Object.assign(this.o, a);
    if (this.calm.matches) { this.power = this.want; this.k = this.kTo; this.mix = 1; if (this.want) for (let i = 0; i < LONG * 4; i++) this.step(1 / 60); this.draw(); return; }
    this.power += (this.want - this.power) * Math.min(1, dt * (this.want ? 1.6 : 5)); this.spare += dt; let n = 0; while (this.spare >= 1 / 60 && n < 3) { this.step(1 / 60); this.spare -= 1 / 60; n++; } if (n === 3) this.spare = 0;
    this.draw(); if (this.want || this.power > 0.004) this.run = requestAnimationFrame(x => this.loop(x)); else { this.power = 0; this.draw(); }
  }
}
