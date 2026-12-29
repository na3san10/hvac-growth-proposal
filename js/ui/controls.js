/* The building blocks every section uses. `bind` is a path into the store, for example "quote.lines.#google.once";
   app.js writes what is typed to that path. `$` amounts are typed and shown in the currency on screen. */
import { html } from './dom.js';
import { plain } from '../core/format.js';
import { S } from '../core/store.js';
import { rateOf } from '../core/money.js';

const attrs = o => html`${o.id && html` id="${o.id}"`}${o.disabled && html` disabled`}${o.empty === null && html` data-empty="null"`}${o.placeholder !== undefined && html` placeholder="${o.placeholder}"`}`;
const idFor = bind => 'f-' + bind.replace(/[^a-z0-9]+/gi, '-');
const shell = (o, inner) => html`<div class="field ${o.cls ?? ''}">${o.label && html`<label for="${o.id ?? idFor(o.bind)}">${o.label}</label>`}${inner}${o.hint && html`<small>${o.hint}</small>`}</div>`;
const rate = o => (o.base ? 1 : rateOf(S.quote) ?? 1);
export const inMoney = (v, o = {}) => (v === null || v === undefined || v === '' ? '' : plain(Math.round(v * rate(o) * 100) / 100));

export const moneyField = o => shell(o, html`<span class="in money"><i aria-hidden="true">$</i><input type="text" inputmode="decimal" autocomplete="off" id="${o.id ?? idFor(o.bind)}" data-bind="${o.bind}" data-as="${o.base ? 'number' : 'money'}" value="${inMoney(o.value, o)}" aria-label="${o.aria ?? o.label}"${attrs({ ...o, id: null })}>${o.after && html`<em>${o.after}</em>`}</span>`);
export const numberField = o => shell(o, html`<span class="in"><input type="text" inputmode="decimal" autocomplete="off" id="${o.id ?? idFor(o.bind)}" data-bind="${o.bind}" data-as="number" value="${plain(o.value)}" aria-label="${o.aria ?? o.label}"${attrs({ ...o, id: null })}>${o.after && html`<em>${o.after}</em>`}</span>`);
export const textField = o => shell(o, html`<input class="in" type="${o.type ?? 'text'}" autocomplete="off" id="${o.id ?? idFor(o.bind)}" data-bind="${o.bind}" value="${o.value ?? ''}" aria-label="${o.aria ?? o.label}"${attrs({ ...o, id: null })}>`);
export const areaField = o => shell(o, html`<textarea class="in" rows="${o.rows ?? 3}" id="${o.id ?? idFor(o.bind)}" data-bind="${o.bind}" ${o.lines && html`data-as="lines"`} aria-label="${o.aria ?? o.label}"${attrs({ ...o, id: null })}>${o.lines ? (o.value ?? []).join('\n') : o.value ?? ''}</textarea>`);
export const selectField = o => shell(o, html`<select class="in" id="${o.id ?? idFor(o.bind)}" ${o.bind && html`data-bind="${o.bind}"`} ${o.do && html`data-do="${o.do}" data-id="${o.key}"`} aria-label="${o.aria ?? o.label}">${o.options.map(([v, n]) => html`<option value="${v}"${v === o.value && html` selected`}>${n}</option>`)}</select>`);

/* On and off. */
export const toggle = o => html`<label class="toggle ${o.cls ?? ''}"><input type="checkbox" role="switch" ${o.bind ? html`data-bind="${o.bind}" data-as="flag"` : html`data-do="${o.do}" data-id="${o.key}"`}${o.on && html` checked`}${o.disabled && html` disabled`} aria-label="${o.aria ?? o.label}"><b aria-hidden="true"></b>${o.show !== false && html`<span>${o.label}</span>`}</label>`;
export const check = o => html`<label class="check"><input type="checkbox" ${o.bind ? html`data-bind="${o.bind}" data-as="flag"` : html`data-do="${o.do}" data-id="${o.key}"`}${o.on && html` checked`}><span>${o.label}</span></label>`;

/* A slider with its value in a field beside it, so a number can be dragged or typed. */
export function slider(o) {
  const r = o.kind === 'money' ? rate(o) : 1, shown = Math.round((+o.value || 0) * r * 100) / 100, max = Math.max(o.max, shown), p = max > o.min ? ((shown - o.min) / (max - o.min)) * 100 : 0;
  const field = o.kind === 'money' ? moneyField : numberField;
  return html`<div class="slide ${o.cls ?? ''}"><div><label for="${idFor(o.bind)}-s">${o.label}</label>${o.fixed ? html`<output>${o.fixed}</output>` : field({ bind: o.bind, value: o.value, aria: o.label + ', exact', after: o.after ?? (o.kind === 'percent' ? '%' : ''), base: o.base })}</div>
  <input type="range" id="${idFor(o.bind)}-s" data-bind="${o.bind}" data-as="${o.kind === 'money' && !o.base ? 'money' : 'number'}" min="${o.min}" max="${max}" step="${o.step ?? 1}" value="${shown}" style="--p:${Math.max(0, Math.min(100, p)).toFixed(2)}%"${o.disabled && html` disabled`}>${o.hint && html`<small>${o.hint}</small>`}</div>`;
}
export const stepper = o => html`<span class="step" role="group" aria-label="${o.label}"><button type="button" data-do="step" data-id="${o.bind}" data-by="-1" data-min="${o.min ?? 1}" aria-label="One less"${o.value <= (o.min ?? 1) && html` disabled`}>−</button><output>${o.value}</output><button type="button" data-do="step" data-id="${o.bind}" data-by="1" data-max="${o.max ?? 99}" aria-label="One more"${o.value >= (o.max ?? 99) && html` disabled`}>+</button></span>`;
/* A choice between a few things. The marker slides to the chosen one. */
export const choice = o => html`<div class="choice ${o.cls ?? ''}" role="radiogroup" aria-label="${o.label}" style="--n:${o.options.length};--i:${Math.max(0, o.options.findIndex(([v]) => v === o.value))}"><b aria-hidden="true"${!o.options.some(([v]) => v === o.value) && html` hidden`}></b>${o.options.map(([v, n]) => html`<button type="button" role="radio" aria-checked="${String(v === o.value)}" tabindex="${v === o.value || (!o.options.some(([x]) => x === o.value) && v === o.options[0][0]) ? 0 : -1}" data-do="${o.do}" data-id="${o.key ?? ''}" data-v="${v}">${n}</button>`)}</div>`;
export const button = (label, act, o = {}) => html`<button type="button" class="btn ${o.cls ?? ''}" data-do="${act}" data-id="${o.key ?? ''}"${o.disabled && html` disabled`}${o.title && html` title="${o.title}"`}>${label}</button>`;
/* A label with a shorter form for narrow screens, so that it always fits on one line. */
export const twoWays = (long, short) => html`<span class="long">${long}</span><span class="short">${short}</span>`;
/* The three kinds of money, each with its own mark everywhere in the app. */
export const mark = kind => html`<i class="mark ${kind}" aria-hidden="true"></i>`;
export const num = (cents, c, f = 'money') => html`<x-num v="${cents}" f="${f}" c="${c ?? 'CAD'}"></x-num>`;
