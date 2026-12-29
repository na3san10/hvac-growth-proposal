/* The website. The real, finished HVAC site runs inside a frame at true laptop or phone size, scaled to fit.
   Nothing in the site is changed: the tour buttons only use the addresses it already has (#services, #contact ...).
   It loads when somebody asks for it. Changing between desktop and phone only changes the size of the frame. */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { S, ui } from '../core/store.js';
import { choice, button } from '../ui/controls.js';
import { toast } from '../ui/toast.js';
import { glide } from '../ui/glide.js';

const SIZE = { desktop: [1440, 900], phone: [390, 844] };
const TOUR = [
  { id: 'design', to: 'house', name: 'Professional design', text: 'A house that opens up as you scroll. It looks like no other HVAC website, and it still says what the company does right away.' },
  { id: 'services', to: 'services', name: 'Services people understand', text: 'Each service is explained by the problem it solves, with the way to get help beside it.' },
  { id: 'equipment', to: 'equipment', name: 'Equipment in 3D', text: 'Visitors can take a heat pump apart and see what they would be paying for.' },
  { id: 'pricing', to: 'pricing', name: 'Clear calls to action', text: 'Straight answers about cost, and a quote button that is always within reach.' },
  { id: 'trust', to: 'about', name: 'Trust and credibility', text: 'How a visit works, step by step, so calling feels safe.' },
  { id: 'form', to: 'contact', name: 'Contact and quotation form', text: 'Short, checked as you type, and easy with one thumb. Try sending it.' },
  { id: 'phone', to: 'house', name: 'Made for phones', text: 'A phone version designed on its own, not a shrunken desktop page.' },
];
const base = '/evenhouse-preview/', offline = false, done = () => {}; let spot = 'house', shown = false, awake = false; export const websiteReady = Promise.resolve();
const frame = () => document.querySelector('#site'), inside = () => { try { return frame()?.contentWindow?.document && frame().contentWindow; } catch { return null; } };

function load() { const f = frame(); if (!f) return; f.closest('.device').dataset.live = 'loading'; f.dataset.failed = ''; if (offline && f.dataset.on) f.src = `${base}?again=${Date.now()}#${spot}`; else { f.src = `${base}#${spot}`; if (f.dataset.on && inside()) f.contentWindow.location.reload(); } f.dataset.on = '1'; }
/* When the website scrolls itself, the browser also scrolls the page around it. While the website is in use, this page stays where it is. */
let kept = null; const hold = ms => { kept = { y: scrollY, until: performance.now() + ms }; };
addEventListener('scroll', () => { if (kept && !S.present && S.at === 'website' && performance.now() < kept.until && Math.abs(scrollY - kept.y) > 0.5) scrollTo({ top: kept.y, behavior: 'instant' }); });
function visit(to) { hold(1500); spot = to; const w = inside(); if (!frame()?.dataset.on) return; if (w) { w.location.hash = to; if (to === 'house') w.scrollTo({ top: 0, behavior: 'smooth' }); } else frame().src = `${base}#${to}`; }
/* Two graphics scenes at once would be too much for a laptop, so the house rests while nobody is looking at it. */
function rest(on) { const h = inside()?.house; if (h) h.paused = on || inside().location.hash === '#equipment'; }

function arrived() {
  const f = frame(), w = inside(), clear = () => { f.closest('.device').dataset.live = 'yes'; done(); if (!awake) rest(true); }; if (!w) { clear(); return; }
  fit(); const t0 = performance.now(), empty = !w.document.querySelector('script'), look = () => { if (frame() !== f) return; if (empty || w.document.documentElement?.classList.contains('ready') || w.document.documentElement?.classList.contains('still') || performance.now() - t0 > 12000) clear(); else setTimeout(look, 80); }; look();
  w.addEventListener('keydown', e => {                                        // the arrow keys keep turning pages after a click inside the website
    if (e.target.closest?.('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey) return; const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (by) { e.preventDefault(); document.dispatchEvent(new CustomEvent('proposal-key', { detail: by })); } else if (e.key === 'Escape' && w.document.documentElement.dataset.view === 'home') document.dispatchEvent(new CustomEvent('proposal-key', { detail: 'exit' }));
  });
}
act({
  device: ({ v }) => { if (v === 'phone') visit('house'); ui({ device: v, tour: v === 'phone' ? 'phone' : S.ui.tour === 'phone' ? 'design' : S.ui.tour }); },
  tour: ({ id }) => { const t = TOUR.find(x => x.id === id), device = id === 'phone' ? 'phone' : S.ui.device ?? 'desktop'; visit(t.to); ui({ tour: id, device, touched: true }); },
  demo: () => { const on = !S.ui.full; ui({ full: on, touched: on || S.ui.touched }); if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else if (!on && !S.present && document.fullscreenElement) document.exitFullscreen().catch(() => {}); setTimeout(fit, 60); },
  touch: () => { ui({ touched: true }); hold(Infinity); frame()?.focus({ preventScroll: true }); },
  again: () => { load(); toast('Loading the website again'); },
});

export function showcase({ S }) {
  const d = S.ui.device ?? 'desktop', at = TOUR.find(t => t.id === (S.ui.tour ?? 'design')), full = !!S.ui.full, live = S.ui.touched || S.present;
  return html`<div class="site ${d}${full ? ' full' : ''}"><div class="head row"><div><h2>This is a real website. Try it.</h2><p class="lede">We designed and built it for Evenhouse, an HVAC company we made up to show our work.</p></div>
      <div class="acts">${choice({ label: 'Preview size', do: 'device', value: d, options: [['desktop', 'Desktop'], ['phone', 'Phone']] })}${button(full ? 'Close full screen' : 'Full screen', 'demo', { cls: full ? 'main' : '' })}<a class="btn" href="https://na3san10.github.io/evenhouse-preview/" target="_blank" rel="noopener">Open separately</a></div></div>
    <div class="play"><div class="glass" data-fit><div class="device"><div class="screen"><img class="poster" src="/evenhouse-preview/link-preview.jpg" alt=""><iframe id="site" title="The finished HVAC website, live" data-keep allow="fullscreen"></iframe>${!live && html`<button type="button" class="shield" data-do="touch"><span class="btn main big">Use the website</span></button>`}<div class="wait" role="status"><p>Opening the website</p>${button('Load again', 'again', { cls: 'small' })}</div></div></div></div>
    <div class="tour glider"><i class="glide" data-keep aria-hidden="true"></i><ul role="list">${TOUR.map(t => html`<li data-key="${t.id}" class="${t === at ? 'at' : ''}"><button type="button" data-do="tour" data-id="${t.id}" aria-pressed="${String(t === at)}">${t.name}</button><div><p>${t.text}</p></div></li>`)}</ul></div></div></div>`;
}
/* How wide a scrollbar is in this browser. The website always has one, and it is kept just outside the picture. */
const BAR = (() => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;top:-99px;width:50px;height:50px;overflow:scroll;scrollbar-width:auto'; document.body.append(d); const w = d.offsetWidth - d.clientWidth; d.remove(); return w; })();
/* Scales the device so that it always fits, without ever changing the size the website believes it has. */
function fit() {
  const g = document.querySelector('.p-website .glass'); if (!g) return; const [w, h] = SIZE[S.ui.device ?? 'desktop'], big = S.ui.full && (S.ui.device ?? 'desktop') === 'desktop', b = g.getBoundingClientRect(); if (!b.width) return;
  const W = big ? Math.round(b.width) : w, H = big ? Math.round(b.height) : h, k = big ? 1 : Math.min(b.width / W, b.height / H, 1), e = g.firstElementChild; const bar = big ? 0 : BAR; e.style.cssText = `--bar-w:${bar}px;--w:${W}px;--h:${H}px;--k:${k.toFixed(4)}`;
}
new ResizeObserver(fit).observe(document.documentElement);
showcase.after = (el, { S }) => {
  document.documentElement.classList.toggle('demo', !!S.ui.full); const f = frame(), looking = S.at === 'website' && !S.panel;
  if (!f.dataset.wired) { f.dataset.wired = '1'; f.addEventListener('load', () => f.dataset.on && arrived()); new ResizeObserver(fit).observe(el.querySelector('.glass')); const box = el.querySelector('.device'); box.addEventListener('pointerenter', () => S.ui.touched && hold(Infinity)); box.addEventListener('pointerleave', () => { kept = null; }); }
  glide(el.querySelector('.tour'), el.querySelector('.tour li.at')); fit(); if (!shown && looking && (S.ui.touched || S.present)) { shown = true; load(); }
  if (looking !== awake) { awake = looking; rest(!looking); if (!looking && S.ui.touched && !S.present) setTimeout(() => { if (S.at !== 'website') ui({ touched: false }); }, 300); }
};
