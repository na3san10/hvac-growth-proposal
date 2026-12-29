/* How the air moves. Real flow formulas, so it behaves like air: a convection cell, flow around an obstacle, flow into an opening.
   Space: y runs 0 (top) to 1 (bottom), x runs 0 to the screen's width divided by its height. Speeds are screen heights per second. */
const wave = (x, y, t) => {                                   // gentle swirls; the sideways slope of one hill function, so air is never created or lost
  const a = 3.1 * x + 1.7 * y + 0.23 * t, b = 2.3 * y - 4.4 * x - 0.31 * t, c = 6.7 * x + 5.9 * y + 0.4 * t;
  const px = 3.1 * Math.cos(a) - 4.4 * 0.7 * Math.cos(b) + 6.7 * 0.22 * Math.cos(c), py = 1.7 * Math.cos(a) + 2.3 * 0.7 * Math.cos(b) + 5.9 * 0.22 * Math.cos(c);
  return [py, -px];
};
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/* o: { x, y, r } the thing on the page the air relates to; k: 0..1 how much of the street's air it draws in; W: width in heights. */
export const FIELDS = {
  /* Welcome: warm air rises on one side of the room, cools, and falls on the other. */
  room(x, y, t, o) {
    const dx = (x - o.x) / 1.32, dy = y - o.y, d = Math.hypot(dx, dy) + 1e-4, w = wave(x, y, t), ring = o.r * 1.12;
    const spin = 0.30 * smooth(ring * 0.72, ring * 1.25, d) * Math.exp(-Math.max(0, d - ring * 1.5) * 1.5) / (0.35 + d);
    const push = d < ring ? (ring - d) * 1.6 : -0.018 * smooth(ring * 1.6, ring * 3, d), n = 0.0075;
    const vx = spin * dy * 1.32 + (dx / d) * push + w[0] * n, vy = -spin * dx + (dy / d) * push + w[1] * n;
    return [vx, vy, smooth(-0.55, 0.62, dx / d - (dy / d) * 0.25), 1];
  },
  /* The opportunity: homeowners drift along the street. Alone, the house stands in the wind; with a system, the air comes in. */
  street(x, y, t, o, k, W) {
    const w = wave(x * 0.9, y * 0.9, t), U = 0.13, dx = x - o.x, dy = y - o.y, r2 = dx * dx + dy * dy + 1e-5, R = o.r * 1.18 * (1 - k * 0.75), R2 = R * R;
    let vx = U, vy = 0; const inside = Math.min(1, R2 / r2);
    vx -= (U * inside * (dx * dx - dy * dy)) / r2 * 1.02; vy -= (U * inside * 2 * dx * dy) / r2 * 1.02;
    if (r2 < R2) { const d = Math.sqrt(r2); vx += (dx / d) * 0.12; vy += (dy / d) * 0.12; }
    const pull = (k * U * 0.92) / (2 * Math.PI), rr = r2 + 0.0008; vx -= (pull * dx) / rr; vy -= (pull * dy) / rr;
    const away = (1 - 0.72 * k) * 0.011; for (const [px, py] of o.others ?? []) { const ex = x - px, ey = y - py, e2 = ex * ex + ey * ey + 0.0015; vx -= (away * ex) / e2; vy -= (away * ey) / e2; }
    const s = Math.hypot(vx, vy), cap = 0.42; if (s > cap) { vx *= cap / s; vy *= cap / s; }
    const near = Math.sqrt(r2), warm = k * smooth(0.62, 0.05, near) * smooth(-0.02, 0.1, k);
    return [vx + w[0] * 0.006, vy + w[1] * 0.006, warm, 1];
  },
  /* Everything arrives. */
  home(x, y, t, o) {
    const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy) + 1e-3, w = wave(x, y, t), v = 0.030 / (0.10 + d) + 0.03, turn = 0.62;
    return [(-dx / d) * v + (dy / d) * v * turn + w[0] * 0.006, (-dy / d) * v - (dx / d) * v * turn + w[1] * 0.006, smooth(1.0, 0.12, d), 1];
  },
  /* A quiet current behind text. */
  calm(x, y, t) { const w = wave(x * 0.7, y * 0.7, t * 0.7); return [0.05 + w[0] * 0.008, w[1] * 0.008, 0.12, 0.42]; },
};

/* Still lines for paper: the same air, drawn once. Used on the cover of the quotation. */
export function stillLines({ W = 1.6, x = 1.1, y = 0.5, r = 0.2, count = 90, steps = 70, seed = 7 } = {}) {
  let s = seed; const random = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [];
  for (let i = 0; i < count; i++) {
    let px = random() * W, py = random(), d = '', warm = 0; for (let k = 0; k < steps; k++) { const [vx, vy, h] = FIELDS.room(px, py, 3, { x, y, r }); if (k % 5 === 0) d += `${k ? 'L' : 'M'}${(px * 1000).toFixed(0)} ${(py * 1000).toFixed(0)}`; px += vx * 0.05; py += vy * 0.05; warm += h; }
    out.push({ d, warm: warm / steps });
  }
  return out;
}
