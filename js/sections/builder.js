/* Build your proposal. Switch services on and off, pick a level, change a quantity or a price, and watch the quotation beside it change. */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { S, edit, set, ui, addCustom, chooseTier } from '../core/store.js';
import { GROUPS } from '../core/catalog.js';
import { cents, isOn, isOptional, needsPrice, rateOf } from '../core/money.js';
import { button, choice, check, stepper, toggle, moneyField, textField, areaField, num, mark, twoWays } from '../ui/controls.js';
import { toast } from '../ui/toast.js';
import { frame } from '../ui/frame.js';
import { currentPackage } from './packages.js';
import { preview } from '../doc/document.js';
import { money, first } from '../core/format.js';

const find = (q, id) => q.lines.find(l => l.id === id);
export const platform = q => { const g = isOn(find(q, 'google') ?? {}), m = isOn(find(q, 'meta') ?? {}); return g && m ? 'both' : g ? 'google' : m ? 'meta' : 'none'; };
act({
  group: ({ v }) => ui({ group: v }), more: ({ id }) => ui({ more: S.ui.more === id ? null : id }),
  include: ({ id, on }) => edit(q => { const l = find(q, id); l.on = on; if (!on) l.optional = false; if (l.countable && !l.qty) l.qty = 1; }),
  tier: ({ id, v }) => edit(q => chooseTier(find(q, id), v)),
  platform: ({ v }) => edit(q => { for (const id of ['google', 'meta']) { const l = find(q, id); if (l) { l.on = v === 'both' || v === id; l.optional = false; } } }),
  addCustom: () => { const id = addCustom(); ui({ group: 'custom', more: id }); setTimeout(() => document.querySelector(`#f-quote-lines-${id}-name`)?.focus(), 60); },
  dropLine: ({ id }) => { const name = find(S.quote, id)?.name || 'Service', i = S.quote.lines.findIndex(l => l.id === id), gone = S.quote.lines[i]; edit(q => q.lines.splice(i, 1)); toast(`${name} removed`, { action: 'Undo', onAction: () => edit(q => q.lines.splice(i, 0, gone)) }); },
  listPrice: ({ id }) => edit(q => { const l = find(q, id); l.once = l.list.once; l.monthly = l.list.monthly; }),
  asDefault: ({ id }) => { const l = find(S.quote, id); set(s => { let c = s.settings.catalog.find(x => x.id === id); if (!c) { c = { id, group: 'custom', includes: [], countable: false, qty: 1 }; s.settings.catalog.push(c); } Object.assign(c, { name: l.name, desc: l.desc }); const t = c.tiers?.find(x => x.id === l.tier) ?? c; Object.assign(t, { once: l.once, monthly: l.monthly, includes: [...l.includes] }); }); edit(q => { const x = find(q, id); x.list = { once: x.once, monthly: x.monthly }; const t = x.tiers?.find(y => y.id === x.tier); if (t) Object.assign(t, { once: x.once, monthly: x.monthly, includes: [...x.includes] }); }); toast('Saved as the default for new proposals'); },
});

function row(l, { admin, cur, S }) {
  const b = `quote.lines.#${l.id}`, state = isOn(l) ? 'on' : isOptional(l) ? 'on opt' : 'off', open = admin && S.ui.more === l.id, rate = rateOf(S.quote) ?? 1, q = l.countable ? Math.max(0, +l.qty) : 1, changed = l.list && (cents(l.once) !== cents(l.list.once) || cents(l.monthly) !== cents(l.list.monthly)), blank = needsPrice(l);
  const price = (key, kind) => (admin && l.on ? moneyField({ bind: `${b}.${key}`, value: blank ? null : l[key], placeholder: blank ? 'Price' : undefined, aria: `${l.name || 'Service'}, ${kind === 'once' ? 'one-time price' : 'monthly price'}${l.countable ? ` for one ${l.unit}` : ''}` }) : html`<b class="${cents(l[key]) ? '' : 'nil'}">${cents(l[key]) ? money(cents(l[key], rate) * (l.on ? q : 1), cur) : key !== 'once' || cents(l.monthly) ? (blank ? '' : 'None') : blank ? (l.on ? 'To be confirmed' : 'No price yet') : 'Included'}</b>`);
  return html`<li class="line ${state}${open ? ' open' : ''}" data-key="${l.id}">${toggle({ label: `Include ${l.name || 'this service'}`, show: false, do: 'include', key: l.id, on: l.on })}
    <div class="what"><h3>${l.name || 'New service'}${isOptional(l) && html`<em>Optional add-on</em>`}${admin && l.on && blank && html`<em>Needs a price</em>`}</h3><p>${l.desc}</p>${l.on && l.tiers?.length > 1 && choice({ label: `Level of ${l.name}`, do: 'tier', key: l.id, value: l.tier, options: l.tiers.map(t => [t.id, t.name]) })}${l.on && l.countable && html`<span class="qty">${stepper({ label: `Number of ${l.unit}s`, bind: b + '.qty', value: +l.qty, max: l.max })}<small>${admin && !blank ? html`${money(cents(l.once, rate) * q || cents(l.monthly, rate) * q, cur)} in total` : +l.qty === 1 ? l.unit : l.unit + 's'}</small></span>`}</div>
    <div class="price once">${price('once', 'once')}</div><div class="price month">${price('monthly', 'month')}</div>
    ${admin && html`<button type="button" class="dots" data-do="more" data-id="${l.id}" aria-expanded="${String(open)}" aria-label="More for ${l.name || 'this service'}"><svg viewBox="0 0 20 20"><circle cx="4" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="16" cy="10" r="1.6"/></svg></button>`}
    ${open && html`<div class="extra"><div class="fields">${textField({ label: 'Name', bind: b + '.name', value: l.name, placeholder: 'For example: Truck lettering' })}${textField({ label: 'Description', bind: b + '.desc', value: l.desc, cls: 'wide2' })}</div>${areaField({ label: 'What is included, one per line', bind: b + '.includes', value: l.includes, lines: true })}${l.note !== undefined && areaField({ label: 'When its fee starts', bind: b + '.note', value: l.note, rows: 2 })}
      <div class="flags">${check({ label: 'Offer as an optional add-on, outside the totals', bind: b + '.optional', on: l.optional })}${check({ label: 'Discounts apply', bind: b + '.discountable', on: l.discountable })}${check({ label: 'Taxable', bind: b + '.taxable', on: l.taxable })}${l.ask && check({ label: 'Free, included in the price', bind: b + '.free', on: l.free })}</div>
      <div class="acts">${changed && button('Back to list price', 'listPrice', { key: l.id, cls: 'small' })}${button('Save as my default', 'asDefault', { key: l.id, cls: 'small' })}${l.custom && button('Remove', 'dropLine', { key: l.id, cls: 'small danger' })}</div></div>`}</li>`;
}
export function builder(c) {
  const { S, q, r, admin, cur } = c, g = S.ui.group ?? 'web', group = GROUPS.find(x => x.id === g), lines = q.lines.filter(l => l.group === g && (admin || l.on || !needsPrice(l))), pack = currentPackage(q, r.deal), was = k => r[k].pack + r[k].off > 0 && html`<s>${money(r[k].list, cur)}</s>`, closed = ['google', 'meta'].some(id => needsPrice(find(q, id) ?? {}));
  return html`<div class="build"><div class="left"><div class="head"><h2>Build your proposal</h2></div>
      ${choice({ label: 'Kind of service', do: 'group', value: g, cls: 'groups', options: GROUPS.map(x => { const n = q.lines.filter(l => l.group === x.id && l.on).length; return [x.id, html`${{ web: 'Website', ads: 'Advertising', extra: twoWays('Growth and care', 'Growth'), custom: 'Custom' }[x.id]}${n > 0 && html`<i>${n}</i>`}`]; }) })}
      <div class="bar"><p>${group.note}</p>${g === 'ads' && (admin || !closed) && choice({ label: 'Advertising platforms', do: 'platform', value: platform(q), options: [['google', 'Google'], ['meta', 'Meta'], ['both', 'Both']] })}${g === 'custom' && admin && button('Add a service', 'addCustom', { cls: 'main small' })}</div>
      ${lines.length ? html`<div class="cols" aria-hidden="true"><span>${mark('once')}One-time</span><span>${mark('month')}Monthly</span></div><ul class="lines">${lines.map(l => row(l, c))}</ul>` : html`<div class="empty"><p>${admin ? 'No custom services yet. Add one for anything this client needs that is not on the list.' : 'No custom services in this proposal.'}</p></div>`}</div>
    <aside class="right"><div class="sums"><div class="from"><p>${pack ? html`Based on <b>${pack.name}</b>${!pack.exact && ', with changes'}` : 'Your own mix'}</p>${admin ? choice({ label: 'Currency', do: 'currency', value: q.currency, options: [['CAD', 'CAD'], ['USD', 'USD']] }) : html`<p>${cur === 'USD' ? 'US dollars' : 'Canadian dollars'}</p>`}</div>
        <div class="two"><div><span>${mark('once')}One-time</span>${was('once')}<strong>${num(r.once.net, cur)}</strong></div><div><span>${mark('month')}Every month</span>${was('monthly')}<strong>${num(r.monthly.net, cur)}</strong></div></div>
        <p class="fine">Before tax. ${r.deal && html`Includes the ${r.deal.name} package saving. `}${r.note && html`${first(r.note)} `}${r.ads.total > 0 && html`Ads: ${money(r.ads.total, cur)} a month, paid to ${[r.ads.google && 'Google', r.ads.meta && 'Meta'].filter(Boolean).join(' and ')}.`}</p>
        <div class="acts">${(admin || r.once.off + r.monthly.off > 0) && button(admin ? 'Adjust the offer' : 'See your offer', 'go', { key: 'offer' })}${button('Open quotation', 'go', { key: 'quotation', cls: 'main' })}</div></div>
      <div class="mini" data-keep data-paper="mini" tabindex="0" role="region" aria-label="Live preview of the quotation"></div></aside></div>`;
}
let before = null;      // the package saving that was there a moment ago, for this same proposal
builder.after = (el, c) => {
  const now = { quote: c.q.id, deal: c.r.deal?.name ?? '' }, was = before; before = now;
  if (was && was.quote === now.quote && was.deal !== now.deal && c.S.at === 'build') { toast(now.deal ? `All of ${now.deal} is in, so its package saving applies` : `Without all of ${was.deal}, its package saving no longer applies`); frame(() => el.querySelector('.sums .two'), { tone: now.deal ? 'good' : 'look', ms: 2200 }); }
  if (['build', 'packages', 'offer'].includes(c.S.at)) preview(el.querySelector('.mini'), c);
};
