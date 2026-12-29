/* Your offer. Separate discounts for one-time and monthly work, always showing the original price, what is saved and what is left. */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { edit } from '../core/store.js';
import { cents, isOn, rateOf } from '../core/money.js';
import { button, choice, moneyField, numberField, num, mark } from '../ui/controls.js';
import { money, percent } from '../core/format.js';

const NAME = { once: 'One-time work', monthly: 'Monthly services' };
act({
  /* Switching between percent and amount keeps the saving the same. */
  offType: ({ id, v }) => edit(q => { const d = q.discount[id]; if (d.type === v) return; const r = proposal.context().r, s = r[id]; d.value = v === 'fixed' ? Math.round(s.off / r.rate) / 100 : Math.round(s.percent * 100) / 100; d.type = v; }),
  offSet: ({ id, v }) => edit(q => { q.discount[id] = { type: 'percent', value: +v }; }), offNone: () => edit(q => { q.discount.once.value = q.discount.monthly.value = 0; }),
  counts: ({ id, on }) => edit(q => { q.lines.find(l => l.id === id).discountable = on; }),
});
function side(key, { q, r, cur, admin }) {
  const s = r[key], d = q.discount[key], fixed = d.type === 'fixed', rate = rateOf(q) ?? 1, top = fixed ? Math.max(1, Math.round(s.eligible / 100)) : 50, v = fixed ? s.off / 100 : Math.min(100, +d.value || 0), p = Math.min(100, (v / Math.max(top, v)) * 100), per = key === 'monthly' ? ' a month' : '';
  return html`<section class="side ${key}" data-key="${key}"><h3>${mark(key === 'once' ? 'once' : 'month')}${NAME[key]}</h3>
    <div class="sum"><dl><div><dt>${s.pack > 0 ? `${r.deal.name} package price` : 'Original price'}</dt><dd class="${s.off ? 'was' : ''}">${num(s.gross, cur)}</dd></div><div class="save${s.off ? ' some' : ''}"><dt>You save${s.off > 0 && html`, ${percent(Math.round(s.percent * 10) / 10)}${s.eligible < s.gross && ' on eligible services'}`}</dt><dd>${num(s.off, cur)}</dd></div></dl><p class="new"><span>New price${per}</span><strong>${num(s.net, cur)}</strong></p></div>
    <div class="peel" aria-hidden="true"><i style="width:${s.gross ? (s.net / s.gross) * 100 : 0}%"></i><b style="width:${s.gross ? (s.off / s.gross) * 100 : 0}%"></b></div>
    ${admin && html`<div class="tools"><div class="acts">${choice({ label: `Kind of discount on ${NAME[key].toLowerCase()}`, do: 'offType', key, value: d.type, options: [['percent', 'Percent'], ['fixed', 'Amount']] })}${fixed ? moneyField({ bind: `quote.discount.${key}.value`, value: d.value, aria: `Discount on ${NAME[key].toLowerCase()}` }) : numberField({ bind: `quote.discount.${key}.value`, value: d.value, after: '%', aria: `Discount on ${NAME[key].toLowerCase()}, percent` })}</div>
      <input type="range" min="0" max="${Math.max(top, Math.ceil(v))}" step="${fixed ? 1 : 0.5}" value="${v}" data-bind="quote.discount.${key}.value" data-as="${fixed ? 'money' : 'number'}" style="--p:${p}%;--tint:var(--${key === 'once' ? 'once' : 'month'})" aria-label="Discount on ${NAME[key].toLowerCase()}"${!s.eligible && html` disabled`}>
      <div class="quick">${[5, 10, 15, 20].map(n => html`<button type="button" data-do="offSet" data-id="${key}" data-v="${n}" aria-pressed="${String(!fixed && +d.value === n)}">${n}%</button>`)}</div></div>`}</section>`;
}
export function offer(c) {
  const { q, r, admin, cur } = c, on = q.lines.filter(l => isOn(l) && cents(l.once) + cents(l.monthly) > 0), any = r.once.off + r.monthly.off > 0;
  return html`<div class="offer"><div class="head row" data-quiet><div><h2>${admin ? 'Find a number that works for both of us.' : 'Your offer'}</h2>${admin ? html`<p class="lede">Move a slider or type a number. Everything else in the proposal follows.</p>` : html`<p class="lede">The full price, what you save, and what you pay.</p>`}</div>${admin && any && button('Remove discounts', 'offNone')}</div>
    <div class="pair">${side('once', c)}${side('monthly', c)}</div>
    ${admin && html`<fieldset class="which"><legend>Discounts apply to</legend>${on.map(l => html`<label class="pill" data-key="${l.id}"><input type="checkbox" data-do="counts" data-id="${l.id}"${l.discountable && html` checked`}><span>${l.name || 'Custom service'}</span></label>`)}</fieldset>`}
    <div class="under"><p>Before tax. Discounts never apply to advertising budgets, because that money goes to the ad platforms.</p>${button('Open quotation', 'go', { key: 'quotation', cls: 'main' })}</div></div>`;
}
/* Clients see this page only when there is something to see. */
offer.when = ({ admin, r }) => admin || r.once.off + r.monthly.off > 0;
