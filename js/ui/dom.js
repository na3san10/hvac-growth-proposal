/* A very small view layer. Views are functions that return html`...`; render() changes only what differs,
   so a field keeps its focus and an open website preview is never reloaded. Everything put into html`` is escaped. */
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, c => MAP[c]);
const put = v => (v === null || v === undefined || v === false || v === true ? '' : Array.isArray(v) ? v.map(put).join('') : v instanceof Raw ? v.s : esc(v));
export const html = (parts, ...values) => new Raw(values.reduce((s, v, i) => s + put(v) + parts[i + 1], parts[0]));
export const raw = s => new Raw(s);

const said = new WeakMap(), typing = el => el === document.activeElement;
export function render(el, view) {
  const s = put(view); if (said.get(el) === s) return false; said.set(el, s);
  const t = document.createElement('template'); t.innerHTML = s; children(el, t.content); return true;
}
const keyOf = n => (n.nodeType === 1 ? n.dataset.key || n.id || null : null);
function children(from, to) {
  const keyed = new Map(); for (const n of from.childNodes) { const k = keyOf(n); if (k) keyed.set(k, n); }
  let at = from.firstChild;
  for (const want of [...to.childNodes]) {
    const k = keyOf(want); let have = k ? keyed.get(k) : at;
    if (!k) while (have && keyOf(have) && !sameKind(have, want)) have = have.nextSibling;
    if (have && sameKind(have, want) && keyOf(have) === k) { if (have !== at) from.insertBefore(have, at); else at = at.nextSibling; keyed.delete(k); patch(have, want); }
    else from.insertBefore(want, at);
  }
  while (at) { const next = at.nextSibling; at.remove(); at = next; }
}
const sameKind = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.type === b.type || a.nodeName !== 'INPUT');
function patch(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  if (a.isEqualNode(b) && !/^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName) && !a.querySelector('input,textarea,select')) return;
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (b.hasAttribute('data-keep')) return;                                     // what it holds, and what was added to it, belongs to someone else
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !(name === 'open' && a.dataset.own) && name !== 'data-live') a.removeAttribute(name);
  if (a.nodeName === 'INPUT') { if (/checkbox|radio/.test(a.type)) a.checked = b.checked; else if (a.type !== 'file' && a.value !== b.value && !typing(a)) a.value = b.value; return; }
  if (a.nodeName === 'TEXTAREA') { if (!typing(a) && a.value !== b.value) a.value = b.value; return; }
  if (a.nodeName === 'X-NUM') return;
  children(a, b);
  if (a.nodeName === 'SELECT') a.value = b.value;
}

/* <x-num v="310000" f="money" c="CAD">: a number that rolls to its new value. The space it needs never changes while it rolls. */
import * as format from '../core/format.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), rolling = new Set(); let frame = 0;
const show = { money: (v, c) => format.money(Math.round(v), c), about: (v, c) => format.about(v, c), count: v => format.count(v), int: v => format.count(Math.round(v)), percent: v => format.percent(Math.round(v * 10) / 10) };
const tick = now => { for (const el of rolling) el.step(now); frame = rolling.size ? requestAnimationFrame(tick) : 0; };
customElements.define('x-num', class extends HTMLElement {
  static observedAttributes = ['v', 'f', 'c'];
  connectedCallback() { this.now ??= +this.getAttribute('v'); this.paint(this.now); }
  attributeChangedCallback(name, was, v) {
    if (!this.isConnected || was === null || was === v) return; const to = +this.getAttribute('v');
    if (name !== 'v' || calm.matches || document.hidden) { rolling.delete(this); this.now = to; this.paint(to); return; }
    this.from = this.now; this.to = to; this.t0 = performance.now(); rolling.add(this); frame ||= requestAnimationFrame(tick);
  }
  step(now) { const t = Math.min(1, (now - this.t0) / 520), e = 1 - (1 - t) ** 4; this.now = this.from + (this.to - this.from) * e; if (t === 1) { this.now = this.to; rolling.delete(this); } this.paint(this.now); }
  paint(v) { const f = this.getAttribute('f') || 'money', cash = f === 'money' || f === 'about', s = show[f](cash && v !== +this.getAttribute('v') ? Math.round(v / 100) * 100 : v, this.getAttribute('c') || 'CAD'); if (this.textContent !== s) this.textContent = s; }
  disconnectedCallback() { rolling.delete(this); this.now = undefined; }
});
