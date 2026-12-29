/* Projections. Editable assumptions, three scenarios, and plain arithmetic. Labelled as an illustration everywhere, also in the quotation. */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { S, edit } from '../core/store.js';
import { FIELDS, SCENARIOS, project } from '../core/projection.js';
import { cents, rateOf } from '../core/money.js';
import { choice, slider, check, num, mark } from '../ui/controls.js';
import { crowd, lines, perDot } from '../ui/charts.js';
import { about, count, money, percent, plural } from '../core/format.js';

act({ scenario: ({ v }) => edit(q => { q.projection.active = v; }) });
export function outcome({ q, r }) {
  const p = q.projection, linked = p.linked && r.ads.total > 0, budget = linked ? r.ads.total : cents(p.budget, rateOf(q) ?? 1), all = SCENARIOS.map(([id, name]) => ({ id, name, a: p.scenarios[id], ...project(budget, p.scenarios[id], rateOf(q) ?? 1) }));
  return { linked, budget, all, now: all.find(x => x.id === p.active) };
}
export function projections(c) {
  const { q, r, cur } = c, p = q.projection, o = outcome(c), n = o.now, b = `quote.projection.scenarios.${p.active}`, unit = perDot(n.clicks);
  const rows = [['Visitors', x => count(Math.round(x.clicks))], ['Inquiries', x => count(x.leads)], ['Qualified leads', x => count(x.qualified)], ['New customers', x => count(x.customers)], ['Potential revenue', x => about(x.revenue, cur)], ['Ad cost per inquiry', x => (x.perLead ? about(x.perLead, cur) : 'None')], ['Ad cost per customer', x => (x.perCustomer ? about(x.perCustomer, cur) : 'None')]];
  return html`<div class="proj"><div class="head row"><div><h2>What could a month of ads bring in?</h2><p class="lede">Illustrative projections from the assumptions below. They are not guaranteed results.</p></div>${choice({ label: 'Scenario', do: 'scenario', value: p.active, options: SCENARIOS })}</div>
    <div class="cols"><div class="dials"><section>${slider({ label: 'Monthly advertising budget', bind: 'quote.projection.budget', value: o.linked ? o.budget / 100 / (rateOf(q) ?? 1) : p.budget, kind: 'money', min: 0, max: 10000, step: 50, cls: 'spend', disabled: o.linked, fixed: o.linked ? money(o.budget, cur) : null })}${r.ads.total > 0 && check({ label: 'Use the budget from this proposal', bind: 'quote.projection.linked', on: p.linked })}</section>
        <section>${FIELDS.map(f => slider({ label: f.name, bind: `${b}.${f.id}`, value: p.scenarios[p.active][f.id], kind: f.kind, min: f.min, max: f.max, step: f.step, hint: f.help }))}</section></div>
      <div class="seen"><ol class="flowline">${[['Visitors', n.clicks, 'int'], ['Inquiries', n.leads, 'count'], ['Qualified', n.qualified, 'count'], ['Customers', n.customers, 'count']].map(([t, v, f]) => html`<li><strong>${num(v.toFixed(3), cur, f)}</strong><span>${t}</span></li>`)}<li class="cash"><strong>${num(Math.round(n.revenue), cur, 'about')}</strong><span>Potential revenue a month</span></li></ol>
        <div class="views"><figure><figcaption><b>Everyone who visits in a month</b><span><i class="dot got"></i>Get in touch <i class="dot won"></i>Become customers</span></figcaption><canvas class="crowd" data-keep role="img" aria-label="${plural(Math.round(n.clicks), 'visitor')}, of whom ${count(n.leads)} get in touch and ${count(n.customers)} become customers"></canvas><small>${unit > 1 ? `Each dot is ${unit} visitors.` : 'Each dot is one visitor.'}</small></figure>
          <figure><figcaption><b>Potential revenue over a year</b></figcaption><div class="year" data-keep tabindex="0"></div><small>The same month repeated 12 times. Real months go up and down.</small></figure></div>
        <div class="table" tabindex="0" role="region" aria-label="Scenario comparison"><table><thead><tr><th scope="col">Each month</th>${o.all.map(x => html`<th scope="col" class="${x.id === p.active ? 'mine' : ''}">${x.name}</th>`)}</tr></thead><tbody>${rows.map(([t, f]) => html`<tr><th scope="row">${t}</th>${o.all.map(x => html`<td class="${x.id === p.active ? 'mine' : ''}">${f(x)}</td>`)}</tr>`)}</tbody></table></div>
        <p class="fine">Built from: ${percent(n.a.conv)} of visitors inquire, ${percent(n.a.qual)} of those qualify, ${percent(n.a.close)} of those book, at ${money(cents(n.a.value, rateOf(q) ?? 1), cur)} a job. Every number is a starting assumption to replace with your own. Revenue is before your costs and before our fees.</p></div></div></div>`;
}
projections.after = (el, c) => { if (!['projections', 'budget', 'levels'].includes(c.S.at)) return; const o = outcome(c); crowd(el.querySelector('.crowd'), o.now); lines(el.querySelector('.year'), { rows: o.all.map(x => ({ id: x.id, name: x.name, monthly: x.revenue, main: x.id === c.q.projection.active })), spend: o.budget, currency: c.cur }); };
