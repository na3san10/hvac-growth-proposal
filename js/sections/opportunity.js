/* The opportunity. Six things worth checking on the left; on the right, one street seen without and with a system.
   Ticking an item keeps it for the quotation ("What we agreed to look into"). */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { S, edit, ui } from '../core/store.js';
import { check, slider } from '../ui/controls.js';
import { glide } from '../ui/glide.js';
import { ended } from '../core/format.js';

export const CHECKS = [
  { id: 'found', name: 'Customers finding competitors first', text: 'When someone nearby needs help, another company may show up before you do.', ask: 'When you search for your main service in your own town, who comes up?' },
  { id: 'visit', name: 'Visitors leaving the website', text: 'A slow or confusing page can lose people who were ready to call.', ask: 'How easy is it to call you from your website on a phone?' },
  { id: 'google', name: 'Limited visibility on Google', text: 'Search results, Maps and your business profile each need attention.', ask: 'Are your services, hours and areas complete on Google Maps?' },
  { id: 'capture', name: 'Inquiries that go nowhere', text: 'A missed call or an unanswered form is often a customer for someone else.', ask: 'What happens when someone calls after hours?' },
  { id: 'steady', name: 'Advertising that starts and stops', text: 'Without a steady plan, busy and quiet months are hard to even out.', ask: 'Which months would you most like to fill?' },
  { id: 'urgent', name: 'Emergency searches', text: 'When a furnace quits at night, the search for help often starts on a phone.', ask: 'Do you want more emergency work, and can you take it on?' },
];
const WITHOUT = ['Limited online visibility', 'Unqualified traffic', 'Missed inquiries', 'Dependence on referrals'], WITH = ['Professional online presence', 'Targeted advertising campaigns', 'Better lead capture', 'Measurable performance', 'Structured customer acquisition'];
act({
  look: ({ id }) => ui({ check: S.ui.check === id ? null : id }),
  flag: ({ id, on }) => edit(q => { q.priorities = on ? [...new Set([...q.priorities, id])] : q.priorities.filter(x => x !== id); }),
});

export function opportunity({ S, q }) {
  const k = S.ui.system ?? 0, on = k >= 50, at = S.ui.check;
  return html`<div class="chance"><div class="list" data-quiet><div class="head"><h2>Where could more customers come from?</h2><p class="lede">Not every HVAC company has these gaps. Let's check which ones are worth a closer look for ${ended(q.client.company || 'you')}</p></div>
    <div class="glider"><i class="glide" data-keep aria-hidden="true"></i><ul>${CHECKS.map(c => html`<li data-key="${c.id}" class="${at === c.id ? 'at' : ''}"><button type="button" data-do="look" data-id="${c.id}" aria-expanded="${String(at === c.id)}"><span>${c.name}</span>${q.priorities.includes(c.id) && html`<em>To look into</em>`}</button>
      <div><div><p>${c.text}</p><p class="ask">${c.ask}</p>${check({ label: 'Let’s look into this', do: 'flag', key: c.id, on: q.priorities.includes(c.id) })}</div></div></li>`)}</ul></div></div>
    <div class="street"><div class="scene" aria-hidden="true"><span class="tag from">Homeowners searching</span>
      <div class="house${on ? ' warm' : ''}" data-air><svg viewBox="0 0 120 110"><path d="M8 54 60 10l52 44M20 46v56h80V46"/><path class="door" d="M50 102V72h20v30"/><path class="win" d="M32 60h13v13H32zM75 60h13v13H75z"/></svg><b>${q.client.company || 'Your business'}</b></div>
      ${[1, 2, 3].map(i => html`<i class="other o${i}" data-other><svg viewBox="0 0 120 110"><path d="M8 54 60 10l52 44M20 46v56h80V46"/></svg></i>`)}<span class="tag to">Other companies</span></div>
      <div class="swap" data-quiet><div class="sides"><h3 class="${on ? '' : 'at'}">Without an optimized digital presence</h3><h3 class="${on ? 'at' : ''}">With a digital growth system</h3></div>
        <input type="range" min="0" max="100" step="1" value="${k}" data-bind="ui.system" data-as="number" style="--p:${k}%" aria-label="From no system to a complete digital growth system">
        <ul class="${on ? 'with' : ''}">${(on ? WITH : WITHOUT).map((t, i) => html`<li data-key="${on ? 'w' : 'n'}${i}" style="--i:${i}">${t}</li>`)}</ul><small>An illustration of the idea, not a measurement of your market.</small></div></div></div>`;
}
opportunity.after = el => glide(el.querySelector('.glider'), el.querySelector('.list li.at'));
