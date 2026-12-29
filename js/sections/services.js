/* Advertising and marketing. Each service has something to try that shows what it does. The examples are examples and say so. */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { S, ui } from '../core/store.js';
import { choice, toggle, mark, twoWays } from '../ui/controls.js';
import { platform } from './builder.js';

const KINDS = [
  { id: 'google', name: 'Google Ads', line: 'Reach people while they are searching for help.', list: ['Search campaigns', 'Local service targeting', 'High-intent keyword targeting', 'Call-focused advertising', 'Conversion tracking'], fee: 'Google Ads management', spend: 'Google' },
  { id: 'meta', name: 'Meta Ads', line: 'Be the name they remember before something breaks.', list: ['Facebook advertising', 'Instagram advertising', 'Retargeting campaigns', 'Promotional campaigns', 'Creative advertising assets'], fee: 'Meta Ads management', spend: 'Meta' },
  { id: 'optimize', name: 'Marketing optimization', short: 'Optimization', line: 'Learn which work brings calls, then do more of it.', list: ['Landing page optimization', 'Google Business Profile optimization', 'Campaign monitoring', 'Lead tracking', 'Conversion analysis', 'Ongoing improvements', 'Performance reporting'], fee: 'Optimization and reporting' },
];
const SEARCH = [
  { q: 'furnace not working', bid: true, why: 'Someone needs help now. This is the search to be first for.', head: 'Furnace repair, today', text: 'Tell us what it is doing. A technician calls you back.' },
  { q: 'heat pump installation quote', bid: true, why: 'They have decided to buy and are choosing a company.', head: 'Heat pump quotes in writing', text: 'We measure your home first, then give one clear price.' },
  { q: 'ac repair near me', bid: true, why: 'Local, urgent, and ready to call.', head: 'Air conditioner repair nearby', text: 'Local technicians. Call and speak to a person.' },
  { q: 'how does a furnace work', bid: false, why: 'Homework, not a customer. We block searches like this so they cost you nothing.' },
  { q: 'hvac technician jobs', bid: false, why: 'A job seeker. Also on the blocked list.' },
];
const PROMO = {
  season: { name: 'Seasonal offer', short: 'Seasonal', words: 'Winter is close. Book your furnace check-up before the first cold week.', act: 'Book now', who: 'Homeowners in your service area' },
  replace: { name: 'Replacement', words: 'Furnace over 15 years old? Get a written price before it decides for you.', act: 'Get quote', who: 'Homeowners in your service area' },
  again: { name: 'Retargeting', words: 'Still thinking about that heat pump? Your questions are free.', act: 'Send message', who: 'People who visited your website and did not call' },
};
const LEADS = [
  { what: 'Phone call, 2 min 10 s', from: 'Google Ads', by: '“furnace not working”', to: 'Repair booked' },
  { what: 'Quote form', from: 'Meta Ads', by: 'Replacement campaign', to: 'Visit booked' },
  { what: 'Phone call, 48 s', from: 'Google Maps', by: 'Business profile', to: 'Check-up booked' },
  { what: 'Quote form', from: 'Google Ads', by: '“heat pump installation quote”', to: 'Outside your area' },
];
act({ kind: ({ v }) => ui({ kind: v }), search: ({ id }) => ui({ search: +id }), promo: ({ v }) => ui({ promo: v }), place: ({ v }) => ui({ place: v }), tracked: ({ on }) => ui({ tracked: on }) });

const label = x => (x.short ? twoWays(x.name, x.short) : x.name), hang = t => (/^[“"]/.test(t) ? html`<q class="hang">${t}</q>` : t);
const demos = {
  google({ S, q }) {
    const i = S.ui.search ?? 0, s = SEARCH[i], co = q.client.company || 'Your company';
    return html`<h3>Which searches are worth paying for?</h3><div class="searches" role="group" aria-label="Pick a search">${SEARCH.map((x, k) => html`<button type="button" data-do="search" data-id="${k}" aria-pressed="${String(k === i)}">${x.q}</button>`)}</div>
      <div class="result ${s.bid ? '' : 'no'}"><p class="query"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 5 5"/></svg>${s.q}</p>
      ${s.bid ? html`<div class="ad"><small><b>Sponsored</b> ${co}</small><strong>${s.head}</strong><p>${s.text}</p><span>Call now</span></div>` : html`<div class="ad none"><strong>No ad shown. No money spent.</strong></div>`}<p class="because">${s.why}</p></div><small>Example ads. The real ones are written for your company and approved by you.</small>`;
  },
  meta({ S, q }) {
    const p = PROMO[S.ui.promo ?? 'season'], story = S.ui.place === 'story', co = q.client.company || 'Your company';
    return html`<h3>The right message for the moment</h3><div class="acts">${choice({ label: 'Campaign', do: 'promo', value: S.ui.promo ?? 'season', options: Object.entries(PROMO).map(([k, v]) => [k, label(v)]) })}${choice({ label: 'Placement', do: 'place', value: story ? 'story' : 'feed', options: [['feed', 'Feed'], ['story', 'Story']] })}</div>
      <div class="social ${story ? 'story' : 'feed'}"><div class="post"><header><i>${co.trim()[0].toUpperCase()}</i><p><b>${co}</b><small>Sponsored</small></p></header><p class="copy">${p.words}</p><img src="/evenhouse-preview/link-preview.jpg" alt="A dark house in the snow with warm light in every window" loading="lazy"><footer><span>${p.name}</span><b>${p.act}</b></footer></div>
      <dl><div><dt>Who sees it</dt><dd>${p.who}</dd></div><div><dt>Where</dt><dd>${story ? 'Instagram and Facebook stories' : 'Facebook and Instagram feeds'}</dd></div><div><dt>What it is for</dt><dd>${S.ui.promo === 'again' ? 'Bringing back interest you already paid for' : 'Being known before the need is urgent'}</dd></div></dl></div><small>Example ad with a picture from our demonstration website.</small>`;
  },
  optimize({ S }) {
    const on = S.ui.tracked ?? false;
    return html`<h3>Four leads came in this week. Which ads should get more money?</h3>${toggle({ label: 'Lead tracking', do: 'tracked', on, cls: 'big' })}
      <div class="leads ${on ? 'on' : ''}"><div class="row top"><span>Lead</span><span>Came from</span><span>Because of</span><span>Outcome</span></div>${LEADS.map(l => html`<div class="row"><span>${l.what}</span>${[l.from, l.by, l.to].map(t => html`<span class="${on ? '' : 'dark'}">${on ? hang(t) : 'Unknown'}</span>`)}</div>`)}</div>
      <p class="because">${on ? 'Now there is an answer: urgent and installation searches bring real work, and one town needs to come off the list.' : 'Without tracking, every lead looks the same and the budget is a guess.'}</p><small>Sample data to show how it works.</small>`;
  },
};
export function services(c) {
  const k = KINDS.find(x => x.id === (c.S.ui.kind ?? (platform(c.q) === 'meta' ? 'meta' : 'google')));
  return html`<div class="offerings"><div class="head row"><div><h2>Three ways to be found, one way to measure it.</h2></div>${choice({ label: 'Service', do: 'kind', value: k.id, options: KINDS.map(x => [x.id, label(x)]), cls: 'wide' })}</div>
    <div class="split" data-key="${k.id}"><div class="demo-box">${demos[k.id](c)}</div><div class="about"><p class="pitch">${k.line}</p><ul>${k.list.map(t => html`<li>${t}</li>`)}</ul>
      <div class="pays"><h4>Who gets paid</h4><p>${mark('month')}<span><b>Us, for the work.</b> ${k.fee}, a fixed monthly fee.</span></p>${k.spend ? html`<p>${mark('spend')}<span><b>${k.spend}, for the ads.</b> You pay your advertising budget to ${k.spend} directly. It is not part of our fees.</span></p>` : html`<p>${mark('spend')}<span><b>Nobody else.</b> There is no advertising budget for this part.</span></p>`}</div></div></div></div>`;
}
