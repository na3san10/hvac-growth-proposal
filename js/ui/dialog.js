/* Questions in the middle of the screen. ask() resolves with the pressed button's value, or null when dismissed. */
import { html, render } from './dom.js';
const box = () => document.querySelector('#dialog'), calm = matchMedia('(prefers-reduced-motion: reduce)'); let done = null, back = null, leaving = 0;
const empty = () => { clearTimeout(leaving); leaving = 0; box().classList.remove('leaving'); box().inert = false; render(box(), ''); box().replaceChildren(); };

/* fields: [{ name, label, type, value, hint }]. With fields, the answer is { button, ...values }. check(values) may return a message to keep the dialog open. */
export function ask({ title, text, fields = [], buttons = [['ok', 'OK', 'main']], check }) {
  close(null); empty(); back = document.activeElement;
  render(box(), html`<div data-shade><form class="box" role="dialog" aria-modal="true" aria-labelledby="ask-t" novalidate><h2 id="ask-t">${title}</h2>${text && html`<p>${text}</p>`}
    ${fields.map(f => html`<div class="field"><label for="ask-${f.name}">${f.label}</label>${f.options ? html`<select class="in" id="ask-${f.name}" name="${f.name}">${f.options.map(([v, n]) => html`<option value="${v}">${n}</option>`)}</select>` : html`<input class="in" id="ask-${f.name}" name="${f.name}" type="${f.type ?? 'text'}" value="${f.value ?? ''}" autocomplete="${f.auto ?? 'off'}" inputmode="${f.mode ?? 'text'}">`}${f.hint && html`<small>${f.hint}</small>`}</div>`)}
    <p class="err" role="alert" hidden></p><div class="acts">${buttons.map(([v, n, cls], i) => html`<button type="${i === buttons.length - 1 ? 'submit' : 'button'}" class="btn ${cls ?? ''}" value="${v}">${n}</button>`)}</div></form></div>`);
  const shade = box().firstElementChild, form = shade.firstElementChild, first = form.querySelector('input,select') ?? form.querySelector('[type=submit]'); first.focus(); first.select?.();
  const answer = async v => {
    if (form.dataset.busy) return; if (v === null || v === 'cancel') return close(null); const values = Object.fromEntries(new FormData(form)); let wrong = '';
    if (v === buttons.at(-1)[0] && check) { const b = form.querySelector('[type=submit]'), said = b.textContent; form.dataset.busy = '1'; const slow = setTimeout(() => { b.textContent = 'Checking'; }, 150); try { wrong = await check(values); } finally { clearTimeout(slow); b.textContent = said; delete form.dataset.busy; } }
    if (wrong) { const e = form.querySelector('.err'); e.textContent = wrong; e.hidden = false; form.querySelector('input')?.focus(); return; } close(fields.length ? { button: v, ...values } : v);
  };
  form.addEventListener('submit', e => { e.preventDefault(); answer(e.submitter?.value ?? buttons.at(-1)[0]); });
  form.addEventListener('click', e => { const b = e.target.closest('button[type=button]'); if (b) answer(b.value); });
  shade.addEventListener('pointerdown', e => { if (e.target === shade) answer(null); }); shade.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); answer(null); } trap(e, form); });
  return new Promise(r => { done = r; });
}
function close(v) { if (!done) return; const d = done; done = null; for (const f of box().querySelectorAll('[type=password]')) f.value = ''; if (calm.matches) empty(); else { box().classList.add('leaving'); box().inert = true; leaving = setTimeout(empty, 190); } if (back?.isConnected) back.focus({ preventScroll: true }); d(v); }
export const isAsking = () => !!done;
/* Tab stays inside an open dialog or panel. */
export function trap(e, root) {
  if (e.key !== 'Tab') return; const f = [...root.querySelectorAll('a[href],button,input,select,textarea,[tabindex="0"]')].filter(x => !x.disabled && x.tabIndex >= 0 && x.offsetParent); if (!f.length) return;
  const first = f[0], last = f.at(-1); if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
