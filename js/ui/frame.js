/* Four corner brackets that lock onto one thing on the page, so nobody has to search for it. They follow it while it moves or the page scrolls.
     frame(() => element, { tone: 'look' | 'good', dim, ms })    tone: something needs attention, or something is right. dim: darken everything else.
   On the white pages of the quotation they are dark green.
     settled() turns them green and lets go. unframe() lets go. */
const calm = matchMedia('(prefers-reduced-motion: reduce)'), PAD = 9;
let host = null, hold = null, shades = [], find = null, now = null, loop = 0, last = 0, timer = 0, quit = 0;
const build = () => { host = document.querySelector('#frame'); host.innerHTML = '<b></b><b></b><b></b><b></b><div><i></i><i></i><i></i><i></i></div>'; hold = host.lastChild; shades = [...host.querySelectorAll('b')]; };
function aim() {
  const e = find?.(); if (!e?.isConnected) return null; const r = e.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight; if (!r.width) return null;
  const room = e.closest('.reader,.mini,.sheet>.body,html.show .part')?.getBoundingClientRect() ?? { left: 0, top: 0, right: W, bottom: H };      // what is scrolled out of its own window is not framed
  const to = [Math.max(3, room.left + 3, r.left - PAD), Math.max(3, room.top + 3, r.top - PAD), Math.min(W - 3, room.right - 3, r.right + PAD), Math.min(H - 3, room.bottom - 3, r.bottom + PAD)]; return to[2] - to[0] > 12 && to[3] - to[1] > 12 ? to : null;
}
function put([l, t, r, b]) {
  hold.style.transform = `translate(${l.toFixed(1)}px,${t.toFixed(1)}px)`; hold.style.width = `${(r - l).toFixed(1)}px`; hold.style.height = `${(b - t).toFixed(1)}px`; if (!host.classList.contains('dim')) return;
  const place = (e, a, c, d, f) => { e.style.cssText = `left:${a}px;top:${c}px;width:${Math.max(0, d - a)}px;height:${Math.max(0, f - c)}px`; }; place(shades[0], 0, 0, innerWidth, t); place(shades[1], 0, b, innerWidth, innerHeight); place(shades[2], 0, t, l, b); place(shades[3], r, t, innerWidth, b);
}
function step(time) {
  const to = aim(), k = calm.matches ? 1 : 1 - Math.exp(-Math.min(48, time - last) / 62); last = time;
  if (to) { now ??= calm.matches ? to : [to[0] - 22, to[1] - 22, to[2] + 22, to[3] + 22]; if (now.some((v, i) => Math.abs(v - to[i]) > 0.2)) now = now.map((v, i) => v + (to[i] - v) * k); put(now); }
  host.classList.toggle('on', !!to && !!find); if (find) host.classList.toggle('ink', !!find()?.closest('.paper')); if (find) quit = time + 260; loop = find || time < quit ? requestAnimationFrame(step) : 0; if (!loop) now = null;
}
export function frame(target, { tone = 'look', dim = false, ms = 0 } = {}) {
  if (!host) build(); clearTimeout(timer); find = target; host.classList.toggle('good', tone === 'good'); host.classList.toggle('dim', dim);
  if (!loop) { now = null; last = performance.now(); loop = requestAnimationFrame(step); } if (ms) timer = setTimeout(unframe, ms);
}
export function unframe() { clearTimeout(timer); find = null; host?.classList.remove('on'); }
export function settled() { if (!find) return; host.classList.add('good'); clearTimeout(timer); timer = setTimeout(unframe, 700); }
