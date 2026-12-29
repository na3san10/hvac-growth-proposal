/* Three levels of growth. The same house with more of its windows lit: each window is something that works for the business.
   Each level is one of the packages, on top of the website that is already in the proposal, so its price is the price on the Packages page. */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { edit } from '../core/store.js';
import { compute, isOn, packageLines, rateOf } from '../core/money.js';
import { project } from '../core/projection.js';
import { button, num, mark } from '../ui/controls.js';
import { count } from '../core/format.js';
import { toast } from '../ui/toast.js';
import { glide } from '../ui/glide.js';

/* A window, its name, and the services that light it. Leads by email and the weekly report come with the Facebook and Instagram ads. */
const ADS = { google: 'Google Ads', meta: 'Facebook, Instagram ads', both: 'Google and Meta ads' };
const WINDOWS = [['site', 'Website', ['site']], ['ads', '', ['google', 'meta']], ['leads', 'Leads sent to your email', ['meta', 'track']], ['report', 'Regular reports', ['meta', 'report']], ['care', 'Hosting and updates', ['care']], ['chatbot', 'AI chatbot', ['chatbot']]];
const LEVELS = [{ id: 'site', pack: 'starter', name: 'Website only', text: 'A professional home for your business. Visitors come from referrals and searches you already get.' }, { id: 'ads', pack: 'growth', name: 'Website and ads', text: 'The same website, with ads that bring new people to you.' }, { id: 'all', pack: 'premium', name: 'Complete growth system', text: 'The website looked after for you, ads that bring people in, and a chatbot that takes their requests.' }];

/* The proposal as it would be at a level. What is already in it keeps its price; the rest comes from the package. */
function level(l, q) {
  const pack = q.packages.find(p => p.id === l.pack), listed = pack ? packageLines(pack, q.lines) : [], web = id => q.lines.find(x => x.id === id)?.group === 'web', on = q.lines.filter(isOn), mine = on.some(x => x.group === 'web');
  const want = new Map(listed.filter(x => !web(x.id) || !mine).map(x => [x.id, x])); if (l.id === 'site') for (const id of want.keys()) if (!web(id)) want.delete(id);
  for (const x of on) if (web(x.id) || l.id === 'all' || want.has(x.id)) want.set(x.id, null);
  const lines = q.lines.map(x => { const w = want.get(x.id), t = w && x.tiers?.find(y => y.id === w.tier); return !want.has(x.id) ? { ...x, on: false, optional: false } : w ? { ...x, on: true, optional: false, qty: w.qty, once: w.once, monthly: w.monthly, ...(t && { tier: t.id, includes: [...t.includes], list: { once: t.once, monthly: t.monthly } }) } : x; });
  return { ...q, lines, deals: true, packageId: l.pack };
}
act({ level: ({ id }) => { const l = LEVELS.find(x => x.id === id); edit(q => { const { lines, deals, packageId } = level(l, q); Object.assign(q, { lines, deals, packageId }); }); toast(`${l.name} is now in the proposal`); } });

const house = lit => html`<svg class="lights" viewBox="0 0 240 190" aria-hidden="true"><path class="shell" d="M22 84 120 16l98 68M40 74v104h160V74M106 178v-34h28v34"/>${[[58, 90], [105, 90], [152, 90], [58, 134], [152, 134]].map(([x, y], i) => { const id = [WINDOWS[1][0], WINDOWS[3][0], WINDOWS[4][0], WINDOWS[2][0], WINDOWS[5][0]][i]; return html`<rect class="${lit.includes(id) ? 'lit' : ''}" x="${x}" y="${y}" width="30" height="26" rx="2"/>`; })}<path class="door lit" d="M106 178v-34h28v34z"/></svg>`;
export function levels({ q, r, cur }) {
  const rate = rateOf(q) ?? 1, on = q.lines.filter(isOn).map(l => l.id).join(), data = LEVELS.map(l => { const at = level(l, q), s = compute(at), has = new Set(s.lines.map(x => x.id)); return { ...l, once: s.once.gross, fee: s.monthly.gross, ads: s.ads.total, to: [s.ads.google && 'Google', s.ads.meta && 'Meta'].filter(Boolean).join(' and '), lit: WINDOWS.filter(w => w[2].some(id => has.has(id))).map(w => w[0]), both: has.has('google') && has.has('meta') ? 'both' : has.has('google') ? 'google' : 'meta', now: at.lines.filter(isOn).map(x => x.id).join() === on, won: s.ads.total ? project(s.ads.total, q.projection.scenarios.moderate, rate) : null }; });
  const topOnce = Math.max(1, ...data.map(d => d.once)), topMonth = Math.max(1, ...data.map(d => d.fee + d.ads));
  return html`<div class="levels"><div class="head"><h2>What each step adds</h2><p class="lede">You can start anywhere and move up later. The website is the same foundation every time.</p></div>
    <div class="trio glider"><i class="glide" data-keep aria-hidden="true"></i>${data.map(d => html`<article data-key="${d.id}" class="${d.now ? 'at' : ''}"><div class="top">${house(d.lit)}<div><h3>${d.name}</h3><p>${d.text}</p></div></div><ul>${WINDOWS.map(([id, t]) => html`<li class="${d.lit.includes(id) ? 'lit' : ''}">${t || ADS[data.at(-1).both]}</li>`)}</ul>
      <dl><div><dt>${mark('once')}To start</dt><dd>${num(d.once, cur)}</dd></div><div class="rail"><i class="once" style="width:${(d.once / topOnce) * 100}%"></i></div><div><dt>${mark('month')}Our monthly fee</dt><dd>${num(d.fee, cur)}</dd></div>${d.ads > 0 ? html`<div><dt>${mark('spend')}Ads, paid to ${d.to}</dt><dd>${num(d.ads, cur)}</dd></div>` : html`<div class="mute"><dt>${mark('spend')}No advertising budget</dt><dd>${num(0, cur)}</dd></div>`}<div class="rail"><i class="month" style="width:${(d.fee / topMonth) * 100}%"></i><i class="spend" style="width:${(d.ads / topMonth) * 100}%"></i></div></dl>
      <p class="guess">${d.won ? html`<b>About ${count(Math.round(d.won.leads))} ${Math.round(d.won.leads) === 1 ? 'inquiry' : 'inquiries'} a month</b> with the moderate assumptions. An illustration, not a promise.` : html`<b>No added traffic is assumed.</b> The website helps you win more of the visitors you already have.`}</p>${button(d.now ? 'In your proposal' : 'Use this level', 'level', { key: d.id, disabled: d.now })}</article>`)}</div>
    <div class="under"><p>Uses the prices in this proposal, before discounts and tax. Bars in each row share one scale.</p>${button('Open quotation', 'go', { key: 'quotation', cls: 'main' })}</div></div>`;
}
levels.after = el => glide(el.querySelector('.trio'), el.querySelector('article.at'));
