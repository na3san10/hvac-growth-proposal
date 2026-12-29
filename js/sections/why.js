/* Why work with us. Principles only: no invented reviews, clients or awards.
   Verified testimonials and case studies are added in admin mode and appear for clients once they are filled in. */
import { html } from '../ui/dom.js';
import { act } from '../core/actions.js';
import { set } from '../core/store.js';
import { button, textField, areaField } from '../ui/controls.js';
import { uid } from '../core/format.js';
import { toast } from '../ui/toast.js';

act({
  addProof: ({ id }) => set(s => s.settings.proof.push({ id: uid(), kind: id, words: '', who: '', company: '' })),
  dropProof: ({ id }) => { let gone, i; set(s => { i = s.settings.proof.findIndex(p => p.id === id); [gone] = s.settings.proof.splice(i, 1); }); toast('Removed', { action: 'Undo', onAction: () => set(s => s.settings.proof.splice(i, 0, gone)) }); },
});
const KIND = { quote: 'Client testimonial', case: 'Case study' };

export function why({ set: st, admin, S }) {
  const proof = st.proof.filter(p => admin || (p.words.trim() && p.who.trim())), edit = admin && !S.present;
  return html`<div class="why"><div class="head" data-quiet><h2>One team, from first click to booked job.</h2><p class="lede">A website alone does not bring customers, and ads alone do not win them. We build both to work together.</p></div>
    <dl data-quiet class="${st.principles.length % 2 ? 'odd' : ''}">${st.principles.map((p, i) => html`<div data-key="p${i}"><dt>${p.name}</dt><dd>${p.text}</dd></div>`)}</dl>
    ${(proof.length > 0 || edit) && html`<div class="proof">${proof.map(p => html`<figure data-key="${p.id}">${edit ? html`<h3>${KIND[p.kind]}</h3>${areaField({ label: p.kind === 'case' ? 'What was done, and the measured result' : 'Their words, exactly as they gave them', bind: `settings.proof.#${p.id}.words`, value: p.words })}<div class="fields">${textField({ label: 'Name', bind: `settings.proof.#${p.id}.who`, value: p.who })}${textField({ label: 'Company', bind: `settings.proof.#${p.id}.company`, value: p.company })}</div>${button('Remove', 'dropProof', { key: p.id, cls: 'text small' })}` : html`<blockquote class="${/^[“"«‘']/.test(p.words.trim()) ? 'hang' : ''}">${p.words.trim()}</blockquote><figcaption>${p.who}${p.company && html`, ${p.company}`}</figcaption>`}</figure>`)}
      ${edit && html`<div class="slot" data-key="slot"><h3>Reserved for real results</h3><p>Add a testimonial or case study when a client has approved it. Clients never see this empty space.</p><div class="acts">${button('Add a testimonial', 'addProof', { key: 'quote', cls: 'small' })}${button('Add a case study', 'addProof', { key: 'case', cls: 'small' })}</div></div>`}</div>`}</div>`;
}
