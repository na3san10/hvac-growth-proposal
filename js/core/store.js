/* Everything the app remembers, and the only place that saves it.
   S.quote is the quotation on screen. S.quotes are the saved ones. Changes to S.quote are kept through a refresh
   right away; "Save" is what puts them in the list of proposals. */
import { newQuote, newRef, newSettings, lineFrom, refreshList, isFirst } from './catalog.js';
import { packageLines, matchesPackage } from './money.js';
import { isSealed, makeKey, seal, unseal } from './vault.js';
import { today, uid } from './format.js';

const DATA = 'proposal.data', STAGE = 'proposal.stage';
export const S = { ready: false, locked: false, passcode: false, mode: 'client', present: false, at: 'start', panel: null, settings: null, quotes: [], quote: null, savedAt: 0, ui: { check: 'found', system: 0, device: innerWidth < 700 ? 'phone' : 'desktop' } };
let key = null, past = [], lastTag = '', lastTime = 0, timer = 0, listeners = [], saving = Promise.resolve();
const copy = v => JSON.parse(JSON.stringify(v));
export const onChange = fn => listeners.push(fn);
export const redraw = () => listeners.forEach(f => f());
let complain = () => {}; export const onTrouble = fn => { complain = fn; };

/* ---------- saving ---------- */
const read = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); return true; } catch (e) { complain(e.name === 'QuotaExceededError' ? 'This browser is out of space for proposals. Export a backup, then delete old ones.' : 'This browser is not letting the app save. Private windows do that.'); return false; } };
const everything = () => ({ v: 1, settings: S.settings, quotes: S.quotes, quote: S.quote });
/* What a client may see while the private data is locked: never the notes, the other proposals or the client list. */
const onStage = () => ({ v: 1, settings: { ...S.settings, lastBackup: '' }, quote: { ...S.quote, internal: '' } });
export function persist() {
  clearTimeout(timer); timer = 0; if (!S.ready) return saving;
  if (S.locked) { write(STAGE, JSON.stringify(onStage())); return saving; }
  const data = everything(), k = key; if (!k) { write(DATA, JSON.stringify(data)); return saving; }
  return (saving = saving.then(async () => { const box = await seal(k, data); if (key === k) write(DATA, box); }).catch(e => complain(e.message)));
}
const later = () => { clearTimeout(timer); timer = setTimeout(persist, 220); };
addEventListener('pagehide', () => timer && persist()); addEventListener('visibilitychange', () => document.hidden && timer && persist());

/* ---------- changing ---------- */
/* Every change to the quotation goes through here, so it can be undone. Quick changes to the same thing count as one. */
export function edit(fn, tag = '') {
  const now = Date.now(), before = JSON.stringify(S.quote); fn(S.quote); if (JSON.stringify(S.quote) === before) { redraw(); return; }
  if (!tag || tag !== lastTag || now - lastTime > 900) { past.push(before); if (past.length > 60) past.shift(); } lastTag = tag; lastTime = now;
  S.quote.updated = now; later(); redraw();
}
export function set(fn) { fn(S); later(); redraw(); }
export const ui = (patch) => { Object.assign(S.ui, patch); redraw(); };
export const canUndo = () => past.length > 0;
export function undo() { const b = past.pop(); if (!b) return false; S.quote = JSON.parse(b); lastTag = ''; later(); redraw(); return true; }
const forget = () => { past = []; lastTag = ''; };

/* ---------- quotations ---------- */
const same = (a, b) => { const c = q => { const { updated, ...rest } = q; return JSON.stringify(rest); }; return c(a) === c(b); };
export const savedCopy = () => S.quotes.find(q => q.id === S.quote.id);
export const isDirty = () => { const s = savedCopy(); return !s || !same(s, S.quote); };
/* True when nothing worth keeping has been entered yet. */
export const isUntouched = () => !savedCopy() && !past.length && !S.quote.client.company;
export function saveQuote() { const q = copy(S.quote), i = S.quotes.findIndex(x => x.id === q.id); if (i < 0) S.quotes.unshift(q); else S.quotes[i] = q; S.savedAt = Date.now(); persist(); redraw(); }
export function openQuote(id) { const q = S.quotes.find(x => x.id === id); if (!q) return; S.quote = copy(q); forget(); later(); redraw(); }
export function startQuote(client) { S.quote = newQuote(S.settings, S.quotes, client); usePackage('growth', true); forget(); later(); redraw(); }
export function duplicateQuote(id, client) {
  const from = id === S.quote.id ? S.quote : S.quotes.find(q => q.id === id); if (!from) return null;
  const q = { ...copy(from), id: uid(), ref: newRef(S.settings, [...S.quotes, S.quote]), status: 'draft', created: Date.now(), updated: Date.now(), date: today() }; if (client) q.client = { ...q.client, ...client };
  S.quotes.unshift(q); persist(); redraw(); return q;
}
export function deleteQuote(id) { const i = S.quotes.findIndex(q => q.id === id), [gone] = i >= 0 ? S.quotes.splice(i, 1) : []; if (S.quote.id === id) startQuote(); persist(); redraw(); return () => { S.quotes.splice(Math.max(0, i), 0, gone); persist(); redraw(); }; }
export function setStatus(id, status) { const s = S.quotes.find(q => q.id === id); if (s) s.status = status; if (S.quote.id === id) S.quote.status = status; later(); redraw(); }
export function resetQuote(how) {
  if (how === 'saved' && savedCopy()) return openQuote(S.quote.id);
  edit(q => { const n = newQuote(S.settings, S.quotes, q.client); for (const k of ['lines', 'packages', 'deals', 'discount', 'taxes', 'ads', 'expenses', 'priorities', 'projection', 'payment', 'terms', 'nextSteps', 'requirements', 'notes']) q[k] = n[k]; q.packageId = null; q.currency = q.base = n.base; q.rate = null; apply(q, 'growth'); });
}

/* ---------- services and packages ---------- */
function apply(q, id) {
  const pack = q.packages.find(p => p.id === id); if (!pack) return; const want = packageLines(pack, q.lines);
  for (const l of q.lines) {
    const w = want.find(x => x.id === l.id); if (l.group === 'custom') continue; l.on = !!w; l.optional = false; if (!w) continue;
    const t = l.tiers?.find(x => x.id === w.tier); if (t) { l.tier = t.id; l.includes = [...t.includes]; l.list = { once: t.once, monthly: t.monthly }; } l.qty = w.qty; l.once = w.once; l.monthly = w.monthly;
  }
  q.packageId = id; q.deals = true;
}
export function usePackage(id, silent) { if (silent) apply(S.quote, id); else edit(q => apply(q, id)); }
export function chooseTier(line, id) { const t = line.tiers.find(x => x.id === id); if (!t) return; line.tier = id; line.once = t.once; line.monthly = t.monthly; line.list = { once: t.once, monthly: t.monthly }; line.includes = [...t.includes]; }
export function addCustom(more = {}) { const l = { ...lineFrom({ id: 'c' + uid(), group: 'custom', name: '', desc: '', includes: [], once: 0, monthly: 0, qty: 1, countable: false }), on: true, custom: true, ...more }; edit(q => q.lines.push(l)); return l.id; }

/* ---------- the passcode ---------- */
export async function setPasscode(code) { key = code ? await makeKey(code) : null; S.passcode = !!key; await persist(); redraw(); }
export async function checkPasscode(code) { return !!(await unseal(code, read(DATA))); }
export async function lock() {
  if (!key) return; await persist(); key = null; S.locked = true; S.mode = 'client'; S.panel = null; S.quotes = []; S.quote.internal = ''; forget(); await persist(); redraw();
}
export async function unlock(code) {
  const box = read(DATA), open = await unseal(code, box); if (!open) return false;
  const shown = read(STAGE); key = open.key; S.locked = false; take(open.data);
  if (shown) { const s = JSON.parse(shown); if (s.quote.id === S.quote.id) S.quote = { ...s.quote, internal: open.data.quote.internal }; renew(); }      // what the client chose while it was locked is kept
  write(STAGE, null); S.mode = 'admin'; forget(); await persist(); redraw(); return true;
}

/* ---------- starting, backup ---------- */
/* A proposal on screen that still has the first list's Growth package, and was never saved or changed, moves to the current prices too. Saved ones never do. */
function renew() {
  const q = S.quote, pack = q.packages?.find(p => p.id === 'growth'); if (q.deals || q.packageId !== 'growth' || !pack || S.quotes.some(x => x.id === q.id) || !q.lines.every(isFirst) || !matchesPackage(pack, q.lines)) return;
  q.lines = S.settings.catalog.map(lineFrom); q.packages = copy(S.settings.packages); apply(q, 'growth');
}
/* Settings saved by an older version keep their values; anything new gets its default. */
function take(d) {
  const base = newSettings(); S.settings = { ...base, ...(d.settings && refreshList(d.settings)), brand: { ...base.brand, ...d.settings?.brand }, timer: { ...base.timer, ...d.settings?.timer } };
  S.quotes = d.quotes || []; S.quote = d.quote || null; if (!S.quote) { S.quote = newQuote(S.settings, S.quotes); apply(S.quote, 'growth'); } else if (d.quotes) renew();
}
export function boot() {
  const raw = read(DATA), stage = read(STAGE);
  if (raw && isSealed(raw)) {
    S.passcode = S.locked = true; S.mode = 'client';
    try { if (stage) take(JSON.parse(stage)); else throw 0; S.staged = true; } catch { take({}); S.staged = false; } S.quotes = [];
  } else { let d = {}; try { d = raw ? JSON.parse(raw) : {}; } catch { write(DATA + '.damaged', raw); complain('The saved proposals could not be read, so a copy was set aside.'); } take(d); }
  S.ready = true;
}
export const backup = () => JSON.stringify({ app: 'hvac-proposal', made: new Date().toISOString(), ...everything() }, null, 1);
export function restore(textFile) {
  const d = JSON.parse(textFile); if (d.app !== 'hvac-proposal' || !Array.isArray(d.quotes) || !d.settings) throw new Error('This file is not a proposal backup.');
  const mine = new Map(S.quotes.map(q => [q.id, q])); let added = 0; for (const q of d.quotes) { const m = mine.get(q.id); if (!m) { S.quotes.push(q); added++; } else if ((q.updated || 0) > (m.updated || 0)) { S.quotes[S.quotes.indexOf(m)] = q; added++; } }
  const quote = S.quote; take({ settings: d.settings, quotes: S.quotes, quote: isUntouched() ? d.quote : quote }); forget(); persist(); redraw(); return added;
}
export function eraseAll() { key = null; write(DATA, null); write(STAGE, null); S.passcode = S.locked = false; S.mode = 'admin'; S.panel = null; take({}); forget(); redraw(); }
/* Two windows would overwrite each other's work. */
addEventListener('storage', e => { if (e.key === DATA && e.newValue && S.ready && !S.locked) complain('This app is also open in another window. Use one at a time, or changes may be lost.'); });
