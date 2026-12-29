/* Short messages at the bottom of the screen, with an optional Undo. */
let box = null, timer = 0, since = 0;
export function toast(text, { action, onAction, bad = false, ms = 3600 } = {}) {
  box ??= document.querySelector('#toast'); clearTimeout(timer);
  const p = document.createElement('p'); p.textContent = text; box.replaceChildren(p); box.classList.toggle('bad', bad);
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action; b.addEventListener('click', () => { hide(); onAction(); }); box.append(b); ms = 7000; }
  box.classList.toggle('aside', !!document.querySelector('#panel:not(.leaving)>div')); since = performance.now(); box.classList.add('on'); timer = setTimeout(hide, ms);
}
const hide = () => box.classList.remove('on');
/* A panel opens where the message is. An older message goes away; one that came with the panel stands beside it. Neither moves while it can be seen. */
export const hush = () => { if (!box?.classList.contains('on')) return; if (performance.now() - since > 300) { clearTimeout(timer); hide(); } else box.classList.add('aside'); };
