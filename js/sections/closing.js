/* The last page. Its buttons make a document or open one; none of them signs or pays for anything. */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { S, edit } from '../core/store.js';
import { ask } from '../ui/dialog.js';
import { button, textField, areaField } from '../ui/controls.js';

act({
  begin: async () => { const b = S.settings.brand, who = [b.email, b.phone].filter(Boolean).join(' or '), first = S.quote.nextSteps[0]; const a = await ask({ title: 'Good. Here is what happens next.', text: `${first ? `First: ${first.name.toLowerCase()}. ` : ''}This page does not send anything by itself, so tell the person who shared it with you. You then get the proposal in writing, and nothing starts until both sides have agreed on the scope and signed a separate agreement. You are not signing or paying for anything today.${who ? ` Questions? Reach us at ${who}.` : ''}`, buttons: [['close', 'Close'], ['see', 'Review my quotation', 'main']] }); if (a === 'see') proposal.go('quotation'); },
  addStep: () => edit(q => q.nextSteps.push({ name: 'New step', text: '' })), dropStep: ({ id }) => edit(q => q.nextSteps.splice(+id, 1)),
});
export function closing({ q, admin, S }) {
  const edits = admin && S.ui.steps;
  return html`<div class="end"><div class="say" data-quiet><h2>Ready to Put Your Business in Front of More Customers?</h2><p class="lede">Let's create a digital system that helps your HVAC business attract attention, build trust, and turn opportunities into customers.</p>
      <div class="acts">${button('Review My Quotation', 'go', { key: 'quotation', cls: 'main big' })}${button("Let's Get Started", 'begin', { cls: 'big' })}</div></div>
    <div class="goal" data-air aria-hidden="true"><svg viewBox="0 0 120 110"><path d="M8 54 60 10l52 44M20 46v56h80V46"/><path class="win" d="M32 60h13v13H32zM75 60h13v13H75zM52 40h16v13H52z"/><path class="door" d="M50 102V72h20v30"/></svg></div>
    <div class="steps" data-quiet><ol>${q.nextSteps.map((s, i) => html`<li data-key="s${i}">${edits ? html`${textField({ bind: `quote.nextSteps.${i}.name`, value: s.name, aria: `Step ${i + 1}` })}${areaField({ bind: `quote.nextSteps.${i}.text`, value: s.text, aria: `Step ${i + 1}, details`, rows: 2 })}${button('Remove', 'dropStep', { key: i, cls: 'text small' })}` : html`<h3>${s.name}</h3><p>${s.text}</p>`}</li>`)}</ol>${admin && html`<div class="acts">${button(edits ? 'Done' : 'Edit the steps', 'editSteps', { cls: 'small' })}${edits && button('Add a step', 'addStep', { cls: 'small' })}</div>`}</div></div>`;
}
import { ui } from '../core/store.js';
act({ editSteps: () => ui({ steps: !S.ui.steps }) });
