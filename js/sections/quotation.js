/* Your quotation. The document itself, and everything that can be done with it. */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { S, isDirty, savedCopy, duplicateQuote, openQuote, saveQuote, ui } from '../core/store.js';
import { payments } from '../core/money.js';
import { button, num, mark, check } from '../ui/controls.js';
import { toast } from '../ui/toast.js';
import { frame, settled } from '../ui/frame.js';
import { ended, plural, validity } from '../core/format.js';
import { TERMS } from '../doc/terms.js';
import { preview, print, warm } from '../doc/document.js';

act({ print: () => print(proposal.context()) });
/* What is still missing before this can go to a client. Only the presenter sees it. Each one knows where it is put right: a panel (and its tab) or a
   section (and its group), and the field itself. */
export function missing({ q, r, set: s }) {
  const b = s.brand, pay = payments(r.once.total, q.payment), out = [], line = id => `.build .line[data-key="${id}"]`, add = (text, to, at) => out.push({ text, to, at }), late = validity(q);
  if (!b.name) add('Your agency has no name yet', { panel: 'settings', tab: 'agency' }, '#f-settings-brand-name'); if (!b.email && !b.phone) add('No way for the client to reach you', { panel: 'settings', tab: 'agency' }, '#f-settings-brand-email');
  if (!q.client.company) add('No client company name', { panel: 'details' }, '#d-company'); if (!q.client.email) add('No client email address', { panel: 'details' }, '#f-quote-client-email'); if (/^Expired/.test(late)) add(`${late}. Give it a new date`, { panel: 'details' }, '#f-quote-date');
  for (const l of r.unpriced) add(`${l.name || 'A custom service'} has no price yet`, { go: 'build', group: l.group }, `#f-quote-lines-${l.id}-${l.group === 'ads' ? 'monthly' : 'once'}`); if (!r.lines.length) add('No services are switched on', { go: 'build' }, '.build .groups');
  for (const l of r.lines) { const lacks = (l.needs ?? []).map(id => q.lines.find(x => x.id === id)).filter(x => x && !r.lines.some(y => y.id === x.id)); if (lacks.length) add(`${l.name} also needs: ${lacks.map(x => x.name).join(', ')}`, { go: 'build', group: lacks[0].group }, line(lacks[0].id)); }
  if (r.ads.total && ['google', 'meta'].every(id => !r.ads[id] || +q.ads[id] === +s.ads[id])) add('The ad budget is still the starting figure, not one you agreed on', { go: 'budget' }, `#f-quote-ads-${r.ads.meta ? 'meta' : 'google'}`);
  if (r.needsRate) add(`No conversion rate, so prices are shown in ${q.base}`, { panel: 'details' }, '#f-quote-rate'); if (!q.taxes.some(t => +t.rate > 0)) add('No tax is set. The document says prices are before tax', { panel: 'details' }, '.sheet [data-do=addTax]');
  if (!q.payment.length) add('No payment structure', { panel: 'details' }, '.sheet [data-do=addPart]'); else if (!pay.complete) add(`Payment parts add up to ${Math.round(pay.whole * 100) / 100}%, not 100%`, { panel: 'details' }, '#f-quote-payment-0-percent'); const t = TERMS.filter(x => !q.terms[x.id]?.trim()); if (t.length) add(`${t.length} of ${TERMS.length} terms are empty`, { panel: 'details' }, `#f-quote-terms-${t[0].id}`);
  return out;
}
act({
  fix: ({ v }) => {
    const m = missing(proposal.context()).find(x => x.text === v); if (!m) return; const find = () => { const e = document.querySelector(m.at); return e?.closest('.in') ?? e; };
    if (m.to.panel) { ui({ tab: m.to.tab ?? S.ui.tab }); S.panel = m.to.panel; proposal.redraw(); } else { if (m.to.group) ui({ group: m.to.group }); proposal.go(m.to.go, { instant: true }); }
    setTimeout(() => {
      const e = document.querySelector(m.at); if (!e) return; e.scrollIntoView({ block: 'center', behavior: 'instant' }); (e.matches('input,textarea,button') ? e : e.querySelector('input,button'))?.focus({ preventScroll: true }); frame(find, { ms: 9000 });
      const done = () => { if (!missing(proposal.context()).some(x => x.at === m.at)) { settled(); removeEventListener('input', later); removeEventListener('click', later); } }, later = () => setTimeout(done, 60); addEventListener('input', later); addEventListener('click', later); setTimeout(() => { removeEventListener('input', later); removeEventListener('click', later); }, 9000);
    }, 90);
  },
});
export function quotation(c) {
  const { q, r, admin, cur } = c, todo = admin ? missing(c) : [], dirty = admin && isDirty(), so = { once: r.once.off + r.once.pack, monthly: r.monthly.off + r.monthly.pack };
  return html`<div class="quote"><div class="side"><div class="head"><h2>Your quotation</h2><p class="lede">${q.client.company ? html`For ${ended(q.client.company)} ` : ''}A preview of what you would receive, not a final offer.</p></div>
      <dl class="mini-sums"><div><dt>${mark('once')}Total initial investment</dt><dd>${num(r.initial.total, cur)}</dd></div><div><dt>${mark('month')}Total monthly investment</dt><dd>${num(r.month.total, cur)}</dd></div>${r.month.platforms > 0 && html`<div class="part-of"><dt>of which paid to the ad platforms</dt><dd>${num(r.month.platforms, cur)}</dd></div>`}${(so.once > 0 || so.monthly > 0) && html`<div class="part-of"><dt>you save</dt><dd>${[so.once > 0 && html`${num(so.once, cur)} once`, so.once > 0 && so.monthly > 0 && ', ', so.monthly > 0 && html`${num(so.monthly, cur)} a month`]}</dd></div>`}</dl>
      <div class="acts">${button('Save as PDF or print', 'print', { cls: 'main' })}</div>
      ${admin && html`<div class="acts tight">${button(dirty ? 'Save' : 'Saved', 'save', { cls: 'small', disabled: !dirty })}${button('Edit details', 'panel', { key: 'details', cls: 'small' })}${button('Duplicate', 'copyThis', { cls: 'small' })}${button('New quotation', 'fresh', { cls: 'small' })}${button('Reset', 'reset', { cls: 'small' })}</div>${check({ label: 'Include the illustrative projection', bind: 'quote.showProjection', on: q.showProjection })}
      ${todo.length > 0 && html`<div class="todo"><h3>${plural(todo.length, 'thing')} to do before you send it</h3><ul>${todo.map(m => html`<li><span>${m.text}</span><button type="button" data-do="fix" data-v="${m.text}" aria-label="Fix: ${m.text}">Fix</button></li>`)}</ul></div>`}`}
      ${!admin && html`<div class="acts tight">${button('Change services', 'go', { key: 'build', cls: 'small' })}${button('Next steps', 'go', { key: 'next', cls: 'small' })}</div>`}</div>
    <div class="reader" data-keep tabindex="0" role="region" aria-label="The quotation, page by page"></div></div>`;
}
quotation.after = (el, c) => { if (['offer', 'budget', 'levels', 'quotation', 'next'].includes(c.S.at)) warm(); if (['quotation', 'levels', 'next'].includes(c.S.at)) preview(el.querySelector('.reader'), c); };
