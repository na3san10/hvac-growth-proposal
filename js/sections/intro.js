/* Welcome. The client's name sits in a thermostat, in the still centre of the room's air. */
import { html, raw } from '../ui/dom.js';
import { button } from '../ui/controls.js';
import { longDate } from '../core/format.js';

const TICKS = raw(Array.from({ length: 73 }, (_, i) => { const a = (135 + i * 3.75) * Math.PI / 180, long = i % 12 === 0, r = long ? 178 : 184; return `<path d="M${(200 + Math.cos(a) * r).toFixed(1)} ${(200 + Math.sin(a) * r).toFixed(1)}L${(200 + Math.cos(a) * 192).toFixed(1)} ${(200 + Math.sin(a) * 192).toFixed(1)}" style="--k:${i}" class="${i <= 46 ? 'lit' : ''}"/>`; }).join(''));
const hand = (135 + 46 * 3.75) * Math.PI / 180, HAND = raw(`<circle cx="${(200 + Math.cos(hand) * 166).toFixed(1)}" cy="${(200 + Math.sin(hand) * 166).toFixed(1)}" r="5"/>`);

export function intro({ q, admin, set }) {
  const name = q.client.company, shown = name || 'Company name', size = Math.max(1, Math.min(2.35, 31 / Math.max(...shown.split(/\s+/).map(w => w.length)), 82 / shown.length));
  return html`<div class="hello">
    <div class="words" data-quiet><h1>Let's Build Your HVAC Business's Next Growth Engine.</h1>
      <p class="lede">Your business already delivers the service. Let's make sure more customers find you, trust you, and choose you.</p>
      <div class="acts">${button('Explore Your Proposal', 'go', { key: 'opportunity', cls: 'main big' })}</div></div>
    <div class="dial" data-air><svg viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="197" class="face"/><g class="ticks">${TICKS}</g><g class="hand">${HAND}</g></svg>
      <div><p>Proposal prepared for</p>${true ? html`<textarea rows="1" class="name" data-bind="quote.client.company" aria-label="Your company name" placeholder="Your company" spellcheck="false" style="font-size:${size.toFixed(2)}rem">${name}</textarea>` : html`<strong class="name" style="font-size:${size.toFixed(2)}rem">${name || 'Your company'}</strong>`}<small>${longDate(q.date)}</small></div></div>
    <p class="by" data-quiet>${set.brand.name && html`By ${set.brand.name}. `}Type your company name in the dial, then try anything. Nothing you change is sent to anyone.</p></div>`;
}
