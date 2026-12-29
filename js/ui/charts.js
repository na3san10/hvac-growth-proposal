/* Two charts, drawn by hand so nothing has to be downloaded.
   crowd(): one dot for every visitor, so the shares are true to scale. lines(): a year of running totals with a reading line. */
import { short, about, count } from '../core/format.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

export function crowd(canvas, { clicks, leads, customers }) {
  const s = (canvas._s ??= { v: null, raf: 0 }), to = [clicks, leads, customers], from = s.v ?? [clicks, 0, 0], t0 = performance.now(); cancelAnimationFrame(s.raf);
  const step = now => { const t = calm.matches || document.hidden ? 1 : Math.min(1, (now - t0) / 480), e = 1 - (1 - t) ** 3; s.v = from.map((a, i) => a + (to[i] - a) * e); paint(canvas, s.v); if (t < 1) s.raf = requestAnimationFrame(step); };
  s.redraw = () => paint(canvas, s.v ?? to); if (!s.ro) { s.ro = new ResizeObserver(() => s.redraw()); s.ro.observe(canvas); } step(t0);
}
export const perDot = clicks => { for (const n of [1, 2, 5, 10, 20, 50, 100]) if (clicks / n <= 700) return n; return 200; };
function paint(c, [clicks, leads, customers]) {
  const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const unit = perDot(clicks), n = Math.round(clicks / unit), L = leads / unit, K = customers / unit; if (n < 1) return;
  const size = Math.min(26, Math.sqrt((w * h) / n)); let cols = Math.max(1, Math.floor(w / size)), gap = w / cols; while (Math.ceil(n / cols) * gap > h && cols < 400) { cols++; gap = w / cols; } const r = Math.max(1.1, gap * 0.3), acc = css('--accent'), hot = css('--month');
  for (let i = 0; i < n; i++) { const x = (i % cols + 0.5) * gap, y = (Math.floor(i / cols) + 0.5) * gap, k = i < K - 0.001 ? Math.min(1, K - i) : 0, l = i < L ? Math.min(1, L - i) : 0; g.beginPath(); g.arc(x, y, r * (l ? 1.12 : 0.82), 0, 7); g.fillStyle = '#ffffff26'; g.fill(); if (l) { g.globalAlpha = l; g.fillStyle = acc; g.fill(); g.globalAlpha = 1; } if (k) { g.globalAlpha = k; g.fillStyle = hot; g.fill(); g.globalAlpha = 1; } }
}

const nice = v => { const p = 10 ** Math.floor(Math.log10(v || 1)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
/* rows: [{ id, name, monthly, main }], spend: monthly ad budget. All in cents. */
export function lines(host, { rows, spend, currency }) {
  host._d = { rows, spend, currency }; if (!host._ro) { host._ro = new ResizeObserver(() => drawLines(host)); host._ro.observe(host); wire(host); } drawLines(host);
}
function drawLines(host) {
  const { rows, spend, currency } = host._d, w = host.clientWidth, h = host.clientHeight; if (w < 80 || h < 80) return; const L = 46, R = Math.min(118, w * 0.25), T = 12, B = 26, top = nice(Math.max(...rows.map(r => r.monthly), spend, 1) * 12 / 4) * 4, X = m => L + ((w - L - R) * m) / 12, Y = v => h - B - ((h - T - B) * v) / top;
  const ends = [...rows.map(r => ({ name: r.name, y: Y(r.monthly * 12), main: r.main })), { name: 'Ad budget', y: Y(spend * 12), spend: true }].sort((a, b) => a.y - b.y); ends.forEach((e, i) => { e.at = i ? Math.max(e.y, ends[i - 1].at + 17) : Math.max(e.y, T + 4); }); for (let i = ends.length - 1, low = h - B + 4; i >= 0; i--) { ends[i].at = Math.min(ends[i].at, low); low = ends[i].at - 17; }
  const ns = 'http://www.w3.org/2000/svg', svg = host.querySelector('svg') ?? host.appendChild(document.createElementNS(ns, 'svg')); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `Potential revenue adding up over 12 months: ${rows.map(r => `${r.name} ${about(r.monthly * 12, currency)}`).join(', ')}. Advertising budget ${about(spend * 12, currency)}.`);
  svg.innerHTML = `${[0, 1, 2, 3, 4].map(i => `<path class="grid" d="M${L} ${Y((top * i) / 4).toFixed(1)}H${w - R}"/><text class="tick" x="${L - 8}" y="${(Y((top * i) / 4) + 4).toFixed(1)}" text-anchor="end">${short((top * i) / 4, currency)}</text>`).join('')}${[0, 3, 6, 9, 12].map(m => `<text class="tick" x="${X(m).toFixed(1)}" y="${h - 6}" text-anchor="middle">${m ? `Month ${m}` : 'Start'}</text>`).join('')}
    <path class="spend" d="M${X(0)} ${Y(0)}L${X(12)} ${Y(spend * 12)}"/>${rows.map(r => `<path class="${r.main ? 'main' : 'side'}" d="M${X(0)} ${Y(0)}L${X(12).toFixed(1)} ${Y(r.monthly * 12).toFixed(1)}"/>`).sort().reverse().join('')}${ends.map(e => `<text class="end ${e.main ? 'main' : ''}" x="${w - R + 10}" y="${(e.at + 4).toFixed(1)}">${e.name}</text>`).join('')}<g class="read" hidden></g>`;
  host._s = { X, Y, L, R, w, h };
}
function wire(host) {
  const tip = host.appendChild(document.createElement('div')); tip.className = 'tip'; tip.hidden = true;
  const show = m => { const { rows, spend, currency } = host._d, { X, Y, h } = host._s, g = host.querySelector('.read'); g.removeAttribute('hidden'); g.innerHTML = `<path d="M${X(m)} 12V${h - 26}"/>${rows.map(r => `<circle cx="${X(m)}" cy="${Y(r.monthly * m)}" r="${r.main ? 5 : 3.5}" class="${r.main ? 'main' : ''}"/>`).join('')}`;
    tip.hidden = false; tip.replaceChildren(Object.assign(document.createElement('b'), { textContent: m ? `After ${count(m)} ${m === 1 ? 'month' : 'months'}` : 'At the start' }), ...[...rows].reverse().map(r => row(r.name, about(r.monthly * m, currency), r.main)), row('Ad budget', about(spend * m, currency))); const x = X(m); tip.style.transform = `translate(${x > host._s.w * 0.5 ? x - tip.offsetWidth - 14 : x + 14}px,14px)`; };
  const row = (a, b, main) => { const p = document.createElement('p'); if (main) p.className = 'main'; p.append(Object.assign(document.createElement('span'), { textContent: a }), Object.assign(document.createElement('span'), { textContent: b })); return p; }, hide = () => { tip.hidden = true; host.querySelector('.read')?.setAttribute('hidden', ''); };
  host.addEventListener('pointermove', e => { const { L, R, w } = host._s, b = host.getBoundingClientRect(); show(Math.max(0, Math.min(12, Math.round(((e.clientX - b.left - L) / (w - L - R)) * 12)))); }); host.addEventListener('pointerleave', hide); host.addEventListener('blur', hide);
  host.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); host._m = Math.max(0, Math.min(12, (host._m ?? 0) + d)); show(host._m); } });
}
