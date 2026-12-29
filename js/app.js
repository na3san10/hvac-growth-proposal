/* Ties everything together: draws the sections, listens to buttons and fields, moves between sections, runs the presentation. */
import { html, render } from './ui/dom.js';
import { button, selectField, num, mark } from './ui/controls.js';
import { ask, isAsking, trap } from './ui/dialog.js';
import { toast, hush } from './ui/toast.js';
import { ACTS, act, at, put } from './core/actions.js';
import { S, boot, onChange, onTrouble, redraw, edit, set, undo, canUndo, isDirty, isUntouched, saveQuote, savedCopy, startQuote, resetQuote, setStatus, lock, unlock, persist, eraseAll } from './core/store.js';
import { compute, rateOf, clamp } from './core/money.js';
import { typed, clock } from './core/format.js';
import { STATUSES } from './core/catalog.js';
import { SECTIONS } from './sections/index.js';
import { websiteReady } from './sections/showcase.js';
const admin = {};
import { Air } from './air/index.js';
import { glide } from './ui/glide.js';
import { frame, unframe } from './ui/frame.js';
import { ink } from './ui/colour.js';

const $ = s => document.querySelector(s), root = document.documentElement, reduced = matchMedia('(prefers-reduced-motion: reduce)');
boot();

/* ---------- drawing ---------- */
const deck = $('#deck');
for (const s of SECTIONS) { const e = document.createElement('section'); e.id = s.id; e.className = `part p-${s.id}${s.air ? '' : ' solid'}`; e.setAttribute('aria-label', s.name); e.innerHTML = '<div class="fit"></div>'; deck.append(e); s.el = e; }
export const context = () => { const r = compute(S.quote); return { S, q: S.quote, r, admin: S.mode === 'admin', cur: r.currency, set: S.settings }; };
const open = () => { const c = context(); return SECTIONS.filter(s => !s.view.when || s.view.when(c)); };
const later = window.requestIdleCallback ?? (f => setTimeout(f, 120)); let resting = 0;
const show = (s, c) => { s.stale = false; if (s.el.hidden) render(s.el.firstElementChild, ''); else { render(s.el.firstElementChild, s.view(c)); s.view.after?.(s.el, c); } };
function catchUp() { resting = 0; const s = SECTIONS.find(x => x.stale); if (!s) return; show(s, context()); if (SECTIONS.some(x => x.stale)) resting = later(catchUp, { timeout: 700 }); }
let drawnAs = '', queued = false; const draw = () => { if (!queued) { queued = true; queueMicrotask(paint); } };
function paint() {
  queued = false; const c = context(), brand = S.settings.brand, turned = drawnAs !== S.mode; drawnAs = S.mode;      // a change of view redraws everything at once, so no private control is left behind
  root.style.setProperty('--accent', brand.accent); root.style.setProperty('--on-accent', ink(brand.accent)); root.classList.toggle('client', !c.admin);
  document.title = c.admin && !S.present ? 'HVAC Proposal' : (c.q.client.company ? `Proposal for ${c.q.client.company}` : 'HVAC Growth Proposal');
  /* Only the section on screen and its neighbours are redrawn right away. The others catch up when the browser has a free moment. */
  const here = SECTIONS.findIndex(s => s.id === S.at); SECTIONS.forEach((s, i) => { s.el.hidden = !!s.view.when && !s.view.when(c); if (turned || Math.abs(i - here) <= 1) show(s, c); else s.stale = true; });
  if (!resting) resting = later(catchUp, { timeout: 700 }); bar(c); remote(); panel(c); air();
}
onChange(draw);

const LOGO = html`<svg viewBox="0 0 44 32" aria-hidden="true"><g fill="none" stroke-width="3" stroke-linecap="round"><path d="M2 7c12 0 12 9 21 9" stroke="#5aa5dc"/><path d="M2 16h21" stroke="currentColor"/><path d="M2 25c12 0 12-9 21-9" stroke="#d9743c"/><circle cx="33" cy="16" r="7" stroke="currentColor"/></g></svg>`;
export const brandMark = b => html`${b.logo ? html`<img src="${b.logo}" alt="">` : LOGO}<span>${b.name || (S.mode === 'admin' ? 'Your agency' : 'Proposal')}</span>`;
const CARET = html`<svg viewBox="0 0 12 8" style="width:.7em"><path d="m1.5 1.5 4.5 4.5 4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>`;
let menu = null;
function bar(c) {
  const list = open(), here = list.find(s => s.id === S.at) ?? list[0], priced = list.findIndex(s => s.id === S.at) >= list.findIndex(s => s.id === 'packages'), dirty = c.admin && isDirty(), saved = c.admin && savedCopy();
  const sections = html`<div class="menu" data-menu="sections"><button type="button" class="btn text" data-do="menu" data-id="sections" aria-expanded="${String(menu === 'sections')}"><span>${here.name}</span>${CARET}</button>${menu === 'sections' && html`<div class="glider"><i class="glide" data-keep aria-hidden="true"></i>${list.map(s => html`<button type="button" data-do="go" data-id="${s.id}"${s.id === S.at && html` aria-current="true"`}>${s.name}</button>`)}</div>`}</div>`;
  const tools = [['Proposals', 'library'], ['Client details', 'details'], ['Settings', 'settings']];
  render($('#bar'), html`<button type="button" class="who" data-do="go" data-id="start" aria-label="Back to the start">${brandMark(c.set.brand)}</button>${sections}<span class="push"></span>
    ${c.admin ? html`<div class="now"><p><b>${c.q.client.company || 'New proposal'}</b><small><span>${c.q.ref}</span> <i>${dirty ? (saved ? 'changed' : 'not saved yet') : 'saved'}</i></small></p>${selectField({ id: 'bar-status', do: 'status', key: c.q.id, aria: 'Status of this proposal', value: c.q.status, options: STATUSES })}${button('Undo', 'undo', { cls: 'text', disabled: !canUndo(), title: 'Undo the last change (Ctrl+Z)' })}${button('Save', 'save', { cls: dirty ? 'main' : '', title: 'Save this proposal (Ctrl+S)' })}</div>
      <span class="only-wide acts" style="gap:.2rem">${tools.map(([n, id]) => button(n, 'panel', { cls: 'text', key: id }))}</span>
      <div class="menu right only-small" data-menu="tools"><button type="button" class="btn text" data-do="menu" data-id="tools" aria-expanded="${String(menu === 'tools')}">Menu</button>${menu === 'tools' && html`<div>${tools.map(([n, id]) => html`<button type="button" data-do="panel" data-id="${id}">${n}</button>`)}<hr><button type="button" data-do="save">Save</button><button type="button" data-do="client">Client view</button></div>`}</div>
      <span class="only-wide">${button('Client view', 'client', { title: 'Hide the private controls (Ctrl+.)' })}</span>` : priced && html`<button type="button" class="sum" data-do="go" data-id="quotation" aria-label="Go to the quotation"><span>${mark('once')}${num(c.r.once.net, c.cur)} once</span><span>${mark('month')}${num(c.r.monthly.net, c.cur)} a month</span></button>`}
    ${button('Slideshow', 'present', { cls: c.admin ? '' : 'main' })}`);
  { const m = $('#bar .menu>.glider'); if (m) glide(m, m.querySelector('[aria-current]')); }
  render($('#corner'), '');
}
function remote() {
  if (!S.present) return render($('#remote'), ''); const list = open(), i = list.findIndex(s => s.id === S.at), t = S.settings.timer;
  render($('#remote'), html`<div class="row">${button('Back', 'prev', { disabled: i <= 0 })}${button('Next', 'next', { cls: 'main', disabled: i >= list.length - 1 })}<span class="where">${list[i]?.name}</span>${t.on && html`<button type="button" class="time" data-do="restart" aria-label="Meeting time, press to start again" title="Meeting time. Press to start again." data-keep></button>`}${button('Pricing', 'go', { key: 'packages', cls: 'text roomy' })}${button('Quotation', 'go', { key: 'quotation', cls: 'text roomy' })}<span class="wide"><button type="button" class="btn text" data-do="point" aria-pressed="${String(!!S.ui.point)}" title="Point at something and darken the rest (S)">Point</button>${button('Full screen', 'full', { cls: 'text' })}</span>${button('Exit', 'exit', { cls: 'text' })}</div>
    <div class="ticks">${list.map((s, k) => html`<button type="button" class="${k < i ? 'past' : ''}" data-do="go" data-id="${s.id}" aria-label="${s.name}" title="${s.name}"${k === i && html` aria-current="true"`}></button>`)}</div>`); tickClock();
}

/* ---------- the air behind the page ---------- */
let sky = null; try { sky = new Air($('#air')); } catch (e) { console.info('Without moving air:', e.message); }
if (sky) sky.anchor = () => {
  const page = SECTIONS.find(s => s.id === S.at)?.el, el = page?.querySelector('[data-air]'); if (!el) return null; const b = el.getBoundingClientRect(), h = innerHeight, mid = r => [(r.left + r.width / 2) / h, (r.top + r.height / 2) / h], [x, y] = mid(b);
  return { x, y, r: b.width / 2 / h, others: [...page.querySelectorAll('[data-other]')].map(o => mid(o.getBoundingClientRect())) };
};
if (sky) sky.quiet = () => [...(SECTIONS.find(s => s.id === S.at)?.el.querySelectorAll('[data-quiet]') ?? [])].slice(0, 3).map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; });
const air = () => { if (!root.classList.contains('ready')) return; const s = SECTIONS.find(x => x.id === S.at); sky?.show(S.panel || S.ui.full ? null : s?.air ?? null, s?.id === 'opportunity' ? (S.ui.system ?? 0) / 100 : undefined); };

/* ---------- moving between sections ---------- */
const stage = id => { const list = SECTIONS.map(s => s.id); for (const s of SECTIONS) { s.el.classList.toggle('on', s.id === id); s.el.classList.toggle('gone', list.indexOf(s.id) < list.indexOf(id)); s.el.inert = !!id && s.id !== id; } };
export function go(id, { instant } = {}) {
  menu = null; const list = open(), next = list.find(s => s.id === id); if (!next) return; const from = list.findIndex(s => s.id === S.at), to = list.indexOf(next); if (next.stale) show(next, context());
  if (S.present) { root.style.setProperty('--way', to < from ? -1 : 1); if (from !== to) next.el.scrollTop = 0; stage(id); } else { const far = Math.abs(to - from) > 2; next.el.scrollIntoView({ behavior: instant || reduced.matches || far ? 'instant' : 'smooth' }); if (far && !instant && !reduced.matches) deck.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'cubic-bezier(.3,0,.3,1)', pseudoElement: '::after' }); }
  if (S.ui.point) { spot = null; unframe(); } S.at = id; history.replaceState(null, '', '#' + id); draw();
}
const move = d => { const list = open(), i = list.findIndex(s => s.id === S.at) + d; if (list[i]) go(list[i].id); };
const seen = new IntersectionObserver(es => { if (S.present) return; for (const e of es) if (e.isIntersecting && S.at !== e.target.id) { S.at = e.target.id; history.replaceState(null, '', '#' + S.at); draw(); } }, { root: document, rootMargin: '-45% 0px -54% 0px' }); SECTIONS.forEach(s => seen.observe(s.el));
addEventListener('scroll', () => root.classList.toggle('moved', scrollY > 8), { passive: true });

/* ---------- presentation ---------- */
let started = 0, quiet = 0;
const tickClock = () => { const e = $('#remote .time'); if (!e || !started) return; const s = (Date.now() - started) / 1000, left = S.settings.timer.minutes * 60 - s, t = left < 0 ? `${clock(-left)} over` : left <= 300 && s > 60 ? `${clock(left)} left` : clock(s); if (e.textContent !== t) e.textContent = t; e.classList.toggle('late', left < 0); }; setInterval(() => S.present && tickClock(), 500);
async function present(on) {
  if (on === S.present) return; menu = null; S.panel = null; point(false);
  if (on) { root.requestFullscreen?.().catch(() => {}); started ||= Date.now();  }
  S.present = on; const here = open().some(s => s.id === S.at) ? S.at : 'start'; S.at = here; if (on) { root.classList.add('entering'); setTimeout(() => root.classList.remove('entering'), 120); } root.classList.toggle('show', on); stage(on ? here : null); if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  paint(); if (!on) { go(here, { instant: true }); } stir();
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && S.ui.full) { S.ui.full = false; draw(); } });
const stir = () => { root.classList.remove('idle'); clearTimeout(quiet); if (S.present) quiet = setTimeout(() => root.classList.add('idle'), 3200); }; for (const t of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(t, stir, { passive: true });

/* Pointing: whatever is under the pointer gets the brackets and the rest goes darker, so everyone in the room looks at the same thing. */
const SPOTS = '.trio article,.bill dl>div,.bill,.line,.side,.sums,.tour li,.list li,.leads .row,.flowline li,.steps li,.why dl>div,.table tr,.views figure,.post,.ad,.about li,.pays p,.demo-box,.mini-sums>div,.dials section,.device,.dial,.swap,.scene,.reader .tr,.reader .totals section,.reader .glance section,.reader .term,.reader .stepline,.reader .ring,.head';
let spot = null; const point = on => { if (!!S.ui.point === on) return; S.ui.point = on; spot = null; unframe(); root.classList.toggle('pointing', on); draw(); };
addEventListener('pointermove', e => { if (!S.ui.point || !S.present) return; const el = e.target.closest?.(SPOTS); if (el && el !== spot) { spot = el; frame(() => spot, { tone: 'good', dim: true }); } }, { passive: true });

let returnTo = null, leaving = 0;
/* A panel slides out again after it is closed. Not when the view changes to the client's: then everything private is gone at once. */
function panel(c) {
  const host = $('#panel'), view = c.admin && S.panel ? admin[S.panel] : null, was = host.dataset.name || '';
  if (view) { clearTimeout(leaving); leaving = 0; host.classList.remove('leaving'); host.inert = false; }
  if (!view && was && c.admin && !reduced.matches) { host.classList.add('leaving'); host.inert = true; clearTimeout(leaving); leaving = setTimeout(() => { leaving = 0; host.classList.remove('leaving'); host.inert = false; render(host, ''); }, 230); }
  else if (view || !leaving || !c.admin) { if (!view) { clearTimeout(leaving); leaving = 0; host.classList.remove('leaving'); host.inert = false; } render(host, view ? html`<div data-shade="panel">${view(c)}</div>` : ''); }
  host.dataset.name = view ? S.panel : ''; deck.inert = !!view;
  if (view && was !== S.panel) { hush(); returnTo ??= document.activeElement; (host.querySelector('[data-first]') ?? host.querySelector('button,input'))?.focus({ preventScroll: true }); }
  if (!view && was) { if (returnTo?.isConnected) returnTo.focus({ preventScroll: true }); returnTo = null; } view?.after?.(host, c);
}
/* Before another proposal replaces the one on screen. Answers false when the user wants to stay. */
export async function keepFirst() {
  if (isUntouched() || !isDirty()) return true; const a = await ask({ title: 'Save this proposal first?', text: `${S.quote.client.company || 'The proposal on screen'} has changes that are not saved.`, buttons: [['cancel', 'Cancel'], ['drop', 'Don’t save'], ['save', 'Save', 'main']] });
  if (a === 'save') saveQuote(); return !!a;
}
act({
  go: ({ id }) => go(id), next: () => move(1), prev: () => move(-1), present: () => present(true), exit: () => present(false), restart: () => { started = Date.now(); tickClock(); }, point: () => point(!S.ui.point),
  full: () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.())?.catch?.(() => toast('Full screen is not available here.')),
  menu: ({ id }) => { menu = menu === id ? null : id; draw(); },
  panel: ({ id }) => { menu = null; S.panel = id || null; draw(); },
  save: () => { menu = null; saveQuote(); toast(`Saved ${S.quote.ref}${S.quote.client.company ? ` for ${S.quote.client.company}` : ''}`); },
  undo: () => { if (undo()) toast('Undone'); }, status: ({ id, el }) => { setStatus(id, el.value); toast(`Marked as ${STATUSES.find(s => s[0] === el.value)[1].toLowerCase()}`); },
  fresh: async () => { if (!(await keepFirst())) return; startQuote(); S.panel = 'details'; toast(`New proposal ${S.quote.ref}`); draw(); },
  reset: async () => {
    const saved = savedCopy(), a = await ask({ title: 'Reset this quotation?', text: 'Client details stay. Undo brings everything back.', buttons: [['cancel', 'Cancel'], ...(saved && isDirty() ? [['saved', 'Back to last save']] : []), ['fresh', 'Reset services and prices', 'danger']] });
    if (!a) return; resetQuote(a); toast(a === 'saved' ? 'Back to the last saved version' : 'Quotation reset');
  },
  step: ({ id, el }) => edit(() => put(S, id, clamp(at(S, id) + +el.dataset.by, +(el.dataset.min ?? 0), +(el.dataset.max ?? 999))), id),
});

/* ---------- buttons and fields ---------- */
addEventListener('click', e => {
  const el = e.target.closest('[data-do]'); if (menu && !e.target.closest('.menu')) { menu = null; draw(); }
  if (!el) { if (e.target.dataset?.shade === 'panel') { S.panel = null; draw(); } return; } if (el.disabled || /^(SELECT|INPUT)$/.test(el.nodeName)) return;
  const f = ACTS[el.dataset.do]; if (f) f({ id: el.dataset.id, v: el.dataset.v, el, e }); else console.error('No action called', el.dataset.do);
});
/* In the list of sections the highlight follows the pointer, and goes back to the open section. */
addEventListener('pointerover', e => { const m = e.target.closest?.('.menu>.glider'); if (m) glide(m, e.target.closest('button') ?? m.querySelector('[aria-current]')); });
addEventListener('change', e => { const el = e.target; if (el.dataset?.do && /^(SELECT|INPUT)$/.test(el.nodeName)) ACTS[el.dataset.do]?.({ id: el.dataset.id, v: el.value, on: el.checked, el, e }); else if (el.dataset?.bind) store(el); });
addEventListener('input', e => { if (e.target.dataset?.bind) store(e.target); });
const READ = {
  money: el => { const n = typed(el.value); return n === null ? null : Math.max(0, n) / (rateOf(S.quote) ?? 1); }, number: el => { const n = typed(el.value); return n === null ? null : Math.max(0, n); },
  flag: el => el.checked, lines: el => el.value.split('\n').map(s => s.trim()).filter(Boolean),
};
function store(el) {
  const { as, bind, empty, top } = el.dataset; let v = as ? READ[as](el) : el.value; if (v === null && empty !== 'null') v = 0; if (top && v > +top) v = +top;
  if (bind.startsWith('quote.')) edit(() => put(S, bind, v), bind); else set(s => put(s, bind, v));
}
/* After leaving a number field, it shows the number the way the app understood it. */
addEventListener('focusout', e => { const el = e.target; if (/money|number/.test(el.dataset?.as ?? '')) requestAnimationFrame(() => { const v = el.getAttribute('value'); if (v !== null && el.value !== v && el !== document.activeElement) el.value = v; }); });
addEventListener('focusin', e => { if (e.target.matches?.('span.in input')) e.target.select(); });

/* ---------- keyboard ---------- */
addEventListener('keydown', e => {
  const el = e.target, field = el.closest?.('input,textarea,select,[contenteditable]'), mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (isAsking()) return;
  if (mod && k === 'z' && !e.shiftKey && (!field || field.type === 'range') && canUndo()) { e.preventDefault(); ACTS.undo(); return; }
  if (el.getAttribute?.('role') === 'radio' && /^arrow/.test(k)) { const all = [...el.parentElement.querySelectorAll('[role=radio]')], n = all[(all.indexOf(el) + (/right|down/.test(k) ? 1 : -1) + all.length) % all.length]; e.preventDefault(); n.click(); n.focus(); return; }
  if (S.panel) { if (k === 'escape') { S.panel = null; draw(); } trap(e, $('#panel')); return; }
  if (k === 'escape') { if (menu) { menu = null; draw(); } else if (S.ui.point) point(false); else if (S.ui.full) ACTS.demo({}); else if (S.present) present(false); return; }
  if (field || mod || e.altKey || !S.present || S.ui.full) return; const page = el.closest?.('.reader,.mini,.table') ?? SECTIONS.find(s => s.id === S.at).el, room = d => (d > 0 ? page.scrollTop + page.clientHeight < page.scrollHeight - 4 : page.scrollTop > 4);
  const by = { arrowright: 1, pagedown: 1, arrowleft: -1, pageup: -1, ' ': e.shiftKey ? -1 : 1, arrowdown: 1, arrowup: -1 }[k];
  if (by) { if (k === ' ' && el.closest('button,a')) return; e.preventDefault(); if (/^arrow(up|down)$/.test(k) && room(by)) page.scrollBy({ top: by * innerHeight * 0.4, behavior: 'smooth' }); else move(by); }
  else if (k === 'home') go(open()[0].id); else if (k === 'end') go(open().at(-1).id); else if (k === 'p') go('packages'); else if (k === 'q') go('quotation'); else if (k === 'f') ACTS.full(); else if (k === 's') point(!S.ui.point);
});
document.addEventListener('proposal-key', e => { if (e.detail === 'exit') { if (S.ui.full) ACTS.demo({}); else if (S.present) present(false); } else if (S.present && !S.ui.full) move(e.detail); });      // keys pressed inside the website preview, see showcase.js

/* ---------- starting ---------- */
websiteReady.then(() => { root.classList.add('ready'); air(); });
S.at = SECTIONS.some(s => '#' + s.id === location.hash) ? location.hash.slice(1) : 'start'; if (!open().some(s => s.id === S.at)) S.at = 'start'; paint(); SECTIONS.forEach(s => s.stale && show(s, context()));
document.fonts.ready.then(() => { if (S.at !== 'start') go(S.at, { instant: true }); });
window.proposal = { S, go, redraw, sky, persist, context };
