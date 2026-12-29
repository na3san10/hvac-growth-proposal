/* Three packages, how they compare, and the client's own mix beside them. Choosing one fills the builder; nothing is locked in. */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { S, edit, ui, usePackage } from '../core/store.js';
import { compute, packageLines, packagePrice, matchesPackage, rateOf, isOn } from '../core/money.js';
import { button, moneyField, num, mark } from '../ui/controls.js';
import { toast } from '../ui/toast.js';
import { glide } from '../ui/glide.js';
import { plural, money, first } from '../core/format.js';

act({
  choose: ({ id }) => { usePackage(id); toast(`${S.quote.packages.find(p => p.id === id).name} is now in the proposal`, { action: 'See the details', onAction: () => proposal.go('build') }); },
  tailor: ({ id }) => { if (S.quote.packageId !== id || !matchesPackage(S.quote.packages.find(p => p.id === id), S.quote.lines)) usePackage(id); proposal.go('build'); },
  compare: () => ui({ compare: !S.ui.compare }), plain: ({ id }) => edit(q => { const p = q.packages.find(x => x.id === id); p.once = p.monthly = null; }),
});
/* The package's flow: one line of air for every channel it opens. */
const flow = n => html`<svg class="flow" viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => { const y = 5 + i * 9, on = Math.abs(i - 3) < n / 2 + (n % 2 ? 0 : 0.5) && (n % 2 || i - 3 < n / 2); return html`<path class="${on ? 'on' : ''}" style="--i:${i}" d="M0 ${y}C110 ${y} 150 ${on ? 32 + (i - 3) * 3 : y} 300 ${on ? 32 + (i - 3) * 3 : y}"/>`; })}</svg>`;
/* Once every service of a cheaper package is switched on, that package is the one being bought, whichever was chosen first. */
export const currentPackage = (q, deal = compute(q).deal) => { const p = q.packages.find(x => x.id === (deal?.id ?? q.packageId)); return p ? { ...p, exact: matchesPackage(p, q.lines) } : null; };
const less = (save, cur) => [save.once > 0 && money(save.once, cur), save.monthly > 0 && `${money(save.monthly, cur)} a month`].filter(Boolean).join(' and ');

export function packages({ S, q, r, admin, cur }) {
  const now = currentPackage(q, r.deal), rate = rateOf(q) ?? 1, edits = admin;
  return html`<div class="packs"><div class="head"><h2>Three places to start. All of them can change.</h2><p class="lede">Pick the closest one, then add or remove anything in the next step. One-time work and monthly work are always priced separately.</p></div>
    <div class="trio glider"><i class="glide" data-keep aria-hidden="true"></i><i class="light" data-keep aria-hidden="true"></i>${q.packages.map(p => { const c = packagePrice(p, q.lines, rate), at = now?.id === p.id; return html`<article data-key="${p.id}" class="${at ? 'at' : ''} ${p.id}">${flow(p.streams)}<h3>${p.name}</h3><p class="promise">${p.promise}</p><p class="who">${p.forWho}</p>
      <div class="cost">${edits ? html`${moneyField({ label: 'One-time', bind: `quote.packages.#${p.id}.once`, value: p.once ?? c.once / 100 / rate, empty: null })}${moneyField({ label: 'Monthly', bind: `quote.packages.#${p.id}.monthly`, value: p.monthly ?? c.monthly / 100 / rate, empty: null })}${(p.once !== null || p.monthly !== null) && button('Use the sum of its services', 'plain', { key: p.id, cls: 'text small' })}` : html`<p>${mark('once')}<b>${num(c.once, cur)}</b> once</p><p>${mark('month')}${c.monthly ? html`<b>${num(c.monthly, cur)}</b> a month` : html`<b>No monthly fee</b>`}</p>`}${(c.save.once > 0 || c.save.monthly > 0) && html`<small class="less">${less(c.save, cur)} less than each service on its own</small>`}${p.note && html`<small>${first(p.note)}</small>`}</div>
      <ul>${p.points.map((t, i) => html`<li class="${i === 0 && /^Everything/.test(t) ? 'all' : ''}">${t}</li>`)}</ul><div class="acts">${button(at ? (now.exact ? 'Chosen' : 'Chosen, with changes') : `Choose ${p.name}`, 'choose', { key: p.id, cls: at ? '' : 'main', disabled: at && now.exact })}${button('Customize', 'tailor', { key: p.id, cls: 'text' })}</div></article>`; })}</div>
    <div class="under"><p>Prices before tax. Advertising budgets are paid to the ad platforms and are not included.</p>${button(S.ui.compare ? 'Hide the comparison' : 'Compare everything', 'compare')}</div>${S.ui.compare && table({ q, r, cur, rate })}</div>`;
}
/* Pointing at a package makes its air move faster, and a soft light follows the pointer. The light is one picture that is moved, never redrawn. */
const wired = new WeakSet(), still = matchMedia('(prefers-reduced-motion: reduce)');
packages.after = el => {
  const trio = el.querySelector('.trio'); if (!trio) return; glide(trio, trio.querySelector('article.at')); if (wired.has(trio)) return; wired.add(trio); if (!matchMedia('(hover:hover)').matches) return;
  const light = trio.querySelector('.light'); let on = null; const blow = (card, rate) => card?.querySelectorAll('.flow .on').forEach(p => p.getAnimations().forEach(a => a.updatePlaybackRate(rate)));
  trio.addEventListener('pointermove', e => { const card = e.target.closest('article'), b = trio.getBoundingClientRect(); light.style.transform = `translate(${(e.clientX - b.left).toFixed(0)}px,${(e.clientY - b.top).toFixed(0)}px)`; if (card === on || still.matches) return; blow(on, 1); blow(card, 2.6); on = card; });
  trio.addEventListener('pointerleave', () => { blow(on, 1); on = null; });
};
function table({ q, r, cur, rate }) {
  const packs = q.packages.map(p => ({ p, has: packageLines(p, q.lines), c: packagePrice(p, q.lines, rate) })), mine = q.lines.filter(isOn), rows = q.lines.filter(l => mine.includes(l) || packs.some(x => x.has.some(h => h.id === l.id)));
  const cell = (l, h) => (h ? (h.tier ? l.tiers.find(t => t.id === h.tier)?.name : l.countable ? plural(+h.qty, l.unit) : html`<svg viewBox="0 0 16 16" role="img" aria-label="Included"><path d="m3 8.5 3.4 3.4L13 4.6"/></svg>`) : html`<i aria-label="Not included"></i>`);
  return html`<div class="table" tabindex="0" role="region" aria-label="Comparison"><table><thead><tr><th scope="col">Service</th>${packs.map(x => html`<th scope="col">${x.p.name}</th>`)}<th scope="col" class="mine">Your proposal</th></tr></thead><tbody>${rows.map(l => html`<tr data-key="${l.id}"><th scope="row">${l.name || 'Custom service'}</th>${packs.map(x => html`<td>${cell(l, x.has.find(h => h.id === l.id))}</td>`)}<td class="mine">${cell(l, mine.includes(l) ? l : null)}</td></tr>`)}</tbody>
    <tfoot><tr><th scope="row">${mark('once')} One-time</th>${packs.map(x => html`<td>${num(x.c.once, cur)}</td>`)}<td class="mine">${num(r.once.gross, cur)}</td></tr><tr><th scope="row">${mark('month')} Each month</th>${packs.map(x => html`<td>${num(x.c.monthly, cur)}</td>`)}<td class="mine">${num(r.monthly.gross, cur)}</td></tr></tfoot></table></div>`;
}
