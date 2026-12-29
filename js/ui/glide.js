/* One highlight for a whole list. It glides to the chosen row and reaches past the text on both sides, so the words never move.
   The list holds an <i class="glide" data-keep></i>; glide(list, row) sends it there, and glide(list, null) hides it. A row that is still
   opening is followed until it stands still. */
const calm = matchMedia('(prefers-reduced-motion: reduce)'), known = new WeakMap(), busy = new Set(); let loop = 0, last = 0;
const sizes = new ResizeObserver(list => { for (const e of list) { const g = known.get(e.target); if (g?.row) wake(g); } });
const wake = g => { g.until = performance.now() + 650; g.calm = 0; busy.add(g); if (!loop) { last = performance.now(); loop = requestAnimationFrame(step); } };
function step(time) {
  const k = calm.matches ? 1 : 1 - Math.exp(-Math.min(48, time - last) / 58); last = time;
  for (const g of busy) {
    const row = g.row?.isConnected ? g.row : null; g.bar.style.opacity = row ? 1 : 0; if (!row) { busy.delete(g); g.now = null; continue; }
    const a = g.host.getBoundingClientRect(), b = row.getBoundingClientRect(); if (!b.width) { busy.delete(g); g.now = null; continue; }
    const to = [b.left - a.left + g.host.scrollLeft, b.top - a.top + g.host.scrollTop, b.width, b.height]; g.now = g.now ? g.now.map((v, i) => (Math.abs(to[i] - v) < 0.3 ? to[i] : v + (to[i] - v) * k)) : to;
    const [x, y, w, h] = g.now; g.bar.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; g.bar.style.width = `${w.toFixed(1)}px`; g.bar.style.height = `${h.toFixed(1)}px`; g.calm = g.now.every((v, i) => v === to[i]) ? g.calm + 1 : 0; if (time > g.until || g.calm > 6) busy.delete(g);
  }
  loop = busy.size ? requestAnimationFrame(step) : 0;
}
export function glide(host, row) {
  const bar = host?.querySelector(':scope>.glide'); if (!bar) return; let g = known.get(host); if (g?.bar !== bar) { g = { host, bar, now: null, row: undefined }; known.set(host, g); sizes.observe(host); }
  if (g.row !== row) { g.row = row; wake(g); }
}
