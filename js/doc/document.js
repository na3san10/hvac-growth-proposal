/* The quotation as a document. One set of real Letter pages is used for the live preview, the print dialog and the PDF, so all three are the same.
   The content is a list of blocks; paginate() measures them and fills the pages, repeating a table's heading when it continues. */
import { html, raw } from '../ui/dom.js';
import { payments, needsPrice } from '../core/money.js';
import { money, longDate, addDays, percent, about, count } from '../core/format.js';
import { TERMS } from './terms.js';
import { CHECKS } from '../sections/opportunity.js';
import { outcome } from '../sections/projections.js';
import { stillLines } from '../air/field.js';
import { onPaper, ink } from '../ui/colour.js';

const AIR = raw(stillLines({ W: 1.75, x: 1.22, y: 0.5, r: 0.24, count: 150 }).map(l => `<path d="${l.d}" stroke="${l.warm > 0.55 ? '#d9743c' : l.warm > 0.4 ? '#9aa9a4' : '#5aa5dc'}"/>`).join(''));
const WHO = html`<svg viewBox="0 0 44 32"><g fill="none" stroke-width="3" stroke-linecap="round"><path d="M2 7c12 0 12 9 21 9" stroke="#5aa5dc"/><path d="M2 16h21" stroke="currentColor"/><path d="M2 25c12 0 12-9 21-9" stroke="#d9743c"/><circle cx="33" cy="16" r="7" stroke="currentColor"/></g></svg>`;
const mark = k => html`<i class="mk ${k}"></i>`, lines = t => String(t ?? '').split(/\n+/).map(s => s.trim()).filter(Boolean);
/* A paragraph longer than a page could never be placed, so very long ones are cut between sentences. */
const chunks = t => lines(t).flatMap(p => (p.length < 900 ? [p] : (p.match(/[^.!?]+[.!?]*\s*/g) ?? [p]).reduce((a, s) => { for (let i = 0; i < s.length; i += 900) { const part = s.slice(i, i + 900); if (a.length && (a.at(-1) + part).length < 900) a[a.length - 1] += part; else a.push(part); } return a; }, [])));

function cover({ q, r, set, cur }) {
  const b = set.brand, c = q.client, until = q.validDays ? longDate(addDays(q.date, q.validDays)) : '', to = [c.contact, c.email, c.phone, c.area].filter(Boolean), by = [b.email, b.phone, b.web, ...lines(b.address)].filter(Boolean), name = c.company || 'Your company', so = { once: r.once.off + r.once.pack, monthly: r.monthly.off + r.monthly.pack }, size = Math.min(25, 320 / Math.max(6, ...name.split(/\s+/).map(w => w.length)), 850 / name.length);
  return html`<div class="cover"><div class="sky"><svg class="air" viewBox="0 0 1750 1000" preserveAspectRatio="xMaxYMid slice"><g fill="none" stroke-width="2.1" stroke-linecap="round" stroke-opacity=".62">${AIR}</g></svg>
      <p class="brand">${b.logo ? html`<img src="${b.logo}" alt="">` : WHO}<b>${b.name || 'HVAC growth'}</b></p><h1>Digital growth proposal</h1><p class="for">A plan to help ${c.company || 'your company'} get found, get trusted and get chosen.</p><div class="ring"><small>Prepared for</small><strong style="font-size:${size.toFixed(1)}px">${name}</strong></div></div>
    <div class="facts"><div><h4>Prepared for</h4><p><b>${name}</b></p>${to.map(t => html`<p>${t}</p>`)}</div>${(b.name || by.length > 0) && html`<div><h4>Prepared by</h4><p><b>${b.name}</b></p>${by.map(t => html`<p>${t}</p>`)}</div>`}<div><h4>Quotation</h4><p><b>${q.ref}</b></p><p>${longDate(q.date)}</p>${until && html`<p>Valid until ${until}</p>`}</div></div>
    <div class="glance"><h2>The investment at a glance</h2><div><section><p>${mark('once')}One-time</p>${so.once > 0 && html`<s>${money(r.once.list, cur)}</s>`}<strong>${money(r.once.net, cur)}</strong><small>${so.once > 0 ? `You save ${money(so.once, cur)}` : 'To build and set up'}</small></section><section><p>${mark('month')}Every month</p>${so.monthly > 0 && html`<s>${money(r.monthly.list, cur)}</s>`}<strong>${money(r.monthly.net, cur)}</strong><small>${so.monthly > 0 ? `You save ${money(so.monthly, cur)} a month` : r.monthly.net ? 'For management and care' : 'No monthly fee'}</small></section><section class="ads"><p>${mark('spend')}Advertising budget</p><strong>${money(r.ads.total, cur)}</strong><small>${r.ads.total ? `A month, paid directly to ${[r.ads.google && 'Google', r.ads.meta && 'Meta'].filter(Boolean).join(' and ')}` : 'None in this proposal'}</small></section></div><p class="fine">Amounts are in ${cur === 'USD' ? 'US' : 'Canadian'} dollars, before tax.${r.converted ? ` Converted from ${q.base} at a rate of ${r.rate}, entered by hand for this quotation.` : ''}</p></div></div>`;
}
const h2 = (t, sub) => ({ keep: true, html: html`<div class="h"><h2>${t}</h2>${sub && html`<p>${sub}</p>`}</div>` });
const para = t => chunks(t).map(p => ({ html: html`<p class="p">${p}</p>` }));

export function blocks(ctx) {
  const { q, r, set, cur } = ctx, out = [], b = set.brand, m = v => money(v, cur), dash = html`<span class="none">None</span>`;
  /* what the conversation was about */
  const look = CHECKS.filter(c => q.priorities.includes(c.id));
  if (look.length || q.requirements.trim()) { out.push(h2('What we heard from you')); if (q.requirements.trim()) out.push(...para(q.requirements)); if (look.length) out.push({ keep: true, html: html`<p class="p lead">Areas we agreed to look into:</p>` }, ...look.map(c => ({ html: html`<div class="li"><b>${c.name}</b><span>${c.text}</span></div>` }))); }
  /* services */
  const head = html`<div class="tr th"><span>Service</span><span>${mark('once')}One-time</span><span>${mark('month')}Monthly</span></div>`, row = l => ({ table: head, html: html`<div class="tr"><div><b>${l.name || 'Custom service'}${l.tiers?.length > 1 && html` <em>${l.tiers.find(t => t.id === l.tier)?.name}</em>`}${l.countable && html` <em>${l.qty} ${l.unit}${l.qty === 1 ? '' : 's'}</em>`}</b>${l.desc && html`<p>${l.desc}</p>`}${l.includes?.length > 0 && html`<p class="inc">${l.includes.join('. ')}.</p>`}</div><span>${l.once ? m(l.once) : l.monthly ? dash : needsPrice(l) ? 'To be confirmed' : 'Included'}</span><span>${l.monthly ? m(l.monthly) : dash}</span></div>` });
  if (r.lines.length) {
    out.push(h2('Services and fees', 'One-time fees cover building and setting up. Monthly fees cover ongoing work.')); out.push({ keep: true, isHead: true, html: head }, ...r.lines.map(row));
    const total = (label, a, c, cls = '') => ({ html: html`<div class="tr sum ${cls}"><span>${label}</span><span>${a}</span><span>${c}</span></div>` }), off = v => (v ? '−' + m(v) : dash), any = r.once.off + r.monthly.off > 0, taxes = [...new Set([...r.once.tax, ...r.monthly.tax].map(t => t.label))], fixedNote = k => (q.discount[k].type === 'percent' && r[k].off ? percent(+q.discount[k].value) : '');
    const sums = r.deal ? [total('Services at their own prices', m(r.once.list), m(r.monthly.list)), total(`${r.deal.name} package saving`, off(r.once.pack), off(r.monthly.pack), 'save'), total(`${r.deal.name} package price`, m(r.once.gross), m(r.monthly.gross))] : [total(any ? 'Original price' : 'Subtotal', m(r.once.gross), m(r.monthly.gross))];
    if (any) { const note = [fixedNote('once') && `${fixedNote('once')} one-time`, fixedNote('monthly') && `${fixedNote('monthly')} monthly`].filter(Boolean).join(', '), some = r.lines.some(l => !l.discountable && l.once + l.monthly > 0); sums.push(total(html`Discount${note && html` (${note}${some && ', on eligible services'})`}`, off(r.once.off), off(r.monthly.off), 'save'), total('Discounted price', m(r.once.net), m(r.monthly.net))); }
    for (const t of taxes) { const a = r.once.tax.find(x => x.label === t), c = r.monthly.tax.find(x => x.label === t); sums.push(total(`${t} (${percent((a ?? c).rate)})`, a ? m(a.amount) : dash, c ? m(c.amount) : dash)); }
    sums.push(total(html`Total for our services${!taxes.length && html`<small>Before any tax that applies</small>`}`, m(r.once.total), html`${m(r.monthly.total)}<small>a month</small>`, 'grand')); out.push({ html: html`<div class="sums">${sums.map(s => s.html)}</div>` }); if (r.note && r.monthly.total) out.push(...para(r.note));
  } else out.push(h2('Services and fees'), ...para('No services have been added yet.'));
  /* advertising money and everything together */
  if (r.ads.total || r.costs.length) {
    out.push(h2('Advertising budget and other costs', r.ads.total ? 'You pay this to the advertising platforms from your own account. It is not part of our fees.' : ''));
    const two = html`<div class="tr th"><span>Paid to</span><span>One-time</span><span>Monthly</span></div>`; out.push({ keep: true, isHead: true, html: two }); for (const [n, v] of [['Google, for search advertising', r.ads.google], ['Meta, for Facebook and Instagram advertising', r.ads.meta]]) if (v) out.push({ table: two, html: html`<div class="tr"><div><b>${mark('spend')}${n}</b></div><span>${dash}</span><span>${m(v)}</span></div>` });
    for (const e of r.costs) if (e.cents) out.push({ table: two, html: html`<div class="tr"><div><b>${mark('spend')}${e.name || 'Other marketing cost'}</b></div><span>${e.every === 'once' ? m(e.cents) : dash}</span><span>${e.every === 'once' ? dash : m(e.cents)}</span></div>` });
  }
  out.push({ html: html`<div class="totals"><section><h3>Total initial investment</h3><strong>${m(r.initial.total)}</strong><p>Paid once${r.costsOnce > 0 && html`. ${m(r.initial.us)} to us and ${m(r.costsOnce)} to others`}</p></section><section><h3>Total monthly investment</h3><strong>${m(r.month.total)}</strong><p>${m(r.month.us)} to us${r.month.platforms > 0 && html`, ${m(r.month.platforms)} to ${[r.ads.google && 'Google', r.ads.meta && 'Meta'].filter(Boolean).join(' and ')}`}${r.month.others > 0 && html`, ${m(r.month.others)} to others`}</p></section></div>` });
  /* optional */
  if (r.extras.length) { const opt = html`<div class="tr th"><span>Optional add-on</span><span>One-time</span><span>Monthly</span></div>`; out.push(h2('Optional add-ons', 'Not included in the totals above. Tell us which ones you would like.'), { keep: true, isHead: true, html: opt }, ...r.extras.map(l => ({ ...row(l), table: opt }))); }
  /* illustration */
  if (q.showProjection && r.ads.total) { const o = outcome(ctx), n = o.now; out.push(h2('Illustrative projection', 'Arithmetic on assumptions we discussed. These are not guaranteed results.'), { html: html`<div class="grid4"><div><b>${count(Math.round(n.clicks))}</b><span>visitors a month</span></div><div><b>${count(n.leads)}</b><span>inquiries</span></div><div><b>${count(n.customers)}</b><span>new customers</span></div><div><b>${about(n.revenue, cur)}</b><span>potential revenue</span></div></div>` }, ...para(`${n.name} scenario: ${money(o.budget, cur)} in monthly advertising at ${about(Math.round(n.a.cpc * 100 * r.rate), cur)} a click, ${percent(n.a.conv)} of visitors inquire, ${percent(n.a.qual)} qualify, ${percent(n.a.close)} book, at ${about(Math.round(n.a.value * 100 * r.rate), cur)} a job.`)); }
  /* payment and terms */
  const pay = payments(r.once.total, q.payment), terms = TERMS.filter(t => q.terms[t.id]?.trim());
  if (pay.rows.length) { out.push(h2('Payment structure', 'For the one-time fees.'), ...pay.rows.map(p => ({ html: html`<div class="tr pay"><div><b>${p.label || 'Payment'}</b></div><span>${percent(p.percent)}</span><span>${m(p.amount)}</span></div>` }))); if (r.monthly.total) out.push(...para(`Monthly fees of ${m(r.monthly.total)} are separate and not part of these payments.`)); }
  out.push(h2('Terms')); if (terms.length) for (const t of terms) chunks(q.terms[t.id]).forEach((p, i) => out.push({ html: html`<div class="term"><b>${i ? '' : t.name}</b><p>${p}</p></div>` })); else out.push(...para('Payment dates, timeline and other terms will be confirmed in a written agreement before any work begins.'));
  if (q.validDays) out.push({ html: html`<div class="term"><b>Proposal validity</b><p>This proposal is valid for ${q.validDays} days, until ${longDate(addDays(q.date, q.validDays))}.</p></div>` });
  if (q.notes.trim()) out.push(h2('Notes'), ...para(q.notes));
  /* next steps and contact */
  if (q.nextSteps.length) out.push(h2('Next steps'), ...q.nextSteps.map((s, i) => ({ html: html`<div class="stepline"><i>${i + 1}</i><p><b>${s.name}</b>${s.text && html`<span>${s.text}</span>`}</p></div>` })));
  const reach = [b.email, b.phone, b.web].filter(Boolean); out.push({ html: html`<div class="bye"><h3>${reach.length ? 'Questions? We are happy to talk them through.' : 'Thank you for your time.'}</h3>${reach.length > 0 && html`<p>${b.name && html`<b>${b.name}</b>`}${reach.map(x => html`<span>${x}</span>`)}</p>`}${b.about && html`<p class="about">${b.about}</p>`}<small>This document is a proposal. It becomes binding only when both sides sign a separate agreement.</small></div>` });
  return out;
}

/* ---------- pages ---------- */
let bench = null; const TOP = 76, ROOM = 1056 - TOP - 78;
function paginate(list) {
  if (!bench) { bench = document.createElement('div'); bench.className = 'paper bench'; bench.setAttribute('aria-hidden', 'true'); document.body.append(bench); }
  bench.innerHTML = list.map(b => `<div class="b">${b.html}</div>`).join(''); const tall = [...bench.children].map(e => e.getBoundingClientRect().height), headOf = new Map(); list.forEach((b, i) => { if (b.isHead) headOf.set(String(b.html), tall[i]); });
  const pages = [[]]; let used = 0; const turn = () => { pages.push([]); used = 0; };
  for (let i = 0; i < list.length; i++) {
    let need = tall[i]; for (let k = i; list[k]?.keep && k + 1 < list.length; k++) need += tall[k + 1];
    if (used && used + need > ROOM) { turn(); const t = list[i].table && String(list[i].table); if (t) { pages.at(-1).push(t); used += headOf.get(t) ?? 30; } }
    pages.at(-1).push(String(list[i].html)); used += tall[i];
  }
  bench.innerHTML = ''; return pages;
}
/* Everything the paper needs, as one string. `made` keeps the last result, because the builder and the quotation show the same pages. */
let made = { key: '', out: '' };
export function pages(ctx) {
  const { q, set } = ctx, b = set.brand, key = JSON.stringify([q, b, document.fonts.status]); if (made.key === key) return made.out; const list = paginate(blocks(ctx)), n = list.length + 1, foot = i => html`<footer><span>${b.footer || b.name || ''}</span><span>${q.ref}, page ${i} of ${n}</span></footer>`;
  const out = html`<div class="sheet-p first">${cover(ctx)}${foot(1)}</div>${list.map((p, i) => html`<div class="sheet-p"><header><b>${b.name || 'Digital growth proposal'}</b><span>Prepared for ${q.client.company || 'your company'}</span></header><div class="flow-p">${raw(p.join(''))}</div>${foot(i + 2)}</div>`)}`;
  made = { key, out: `<div class="paper" style="--acc:${onPaper(b.accent)};--acc-in:${ink(onPaper(b.accent))}">${raw(out.s ?? String(out))}</div>`, n }; return made.out;
}
export const pageCount = () => made.n ?? 0;
const waits = new WeakMap();
/* Puts the pages into a preview, scaled to its width. Waits a moment while a slider is still moving. */
export function preview(host, ctx, now) {
  clearTimeout(waits.get(host)); const go = () => { const s = pages(ctx); if (host._shown !== s) { host._shown = s; const top = host.scrollTop; host.innerHTML = s; host.scrollTop = top; } fit(host); }; if (now || !host._shown) go(); else waits.set(host, setTimeout(go, 140));
  if (!host._ro) { host._ro = new ResizeObserver(() => fit(host)); host._ro.observe(host); }
}
const fit = host => { const p = host.firstElementChild, w = host.clientWidth - 2; if (p && w > 40) p.style.zoom = Math.min(1.25, w / 816).toFixed(4); };

/* ---------- out ---------- */
export const fileName = q => `Proposal ${q.ref}${q.client.company ? ' ' + q.client.company : ''}`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
export const warm = () => {};
export async function print(ctx) {
  await document.fonts.ready; const host = document.querySelector('#print'), title = document.title; host.innerHTML = pages(ctx); document.title = fileName(ctx.q); await Promise.all([...host.querySelectorAll('img')].map(i => i.decode?.().catch(() => {})));
  addEventListener('afterprint', () => { document.title = title; host.replaceChildren(); }, { once: true }); window.print();
}
