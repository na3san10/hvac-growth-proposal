/* Numbers and dates as people read them. */
const cache = {}, nf = (key, options) => (cache[key] ??= new Intl.NumberFormat('en-CA', options));

/* Whole amounts drop the ".00"; anything else shows its cents. */
export function money(c, currency = 'CAD', { exact = false } = {}) {
  const whole = !exact && Math.round(c) % 100 === 0;
  return nf(`m${currency}${whole}`, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(c / 100);
}
/* For projections: nobody should read cents into an estimate. */
export const about = (c, currency) => money(Math.round(c / 100) * 100, currency);
export const short = (c, currency) => { const v = c / 100, k = Math.abs(v) >= 1e6 ? [1e6, 'M'] : Math.abs(v) >= 1e4 ? [1e3, 'k'] : [1, '']; return '$' + nf('s' + k[1], { maximumFractionDigits: k[1] === 'M' ? 1 : 0 }).format(v / k[0]) + k[1]; };
export const count = n => nf(n < 10 && n % 1 ? 'c1' : 'c0', { maximumFractionDigits: n < 10 && n % 1 ? 1 : 0 }).format(n);
export const percent = n => nf('p', { maximumFractionDigits: 2 }).format(n) + '%';
export const plain = v => (v === null || v === undefined || v === '' ? '' : nf('f', { maximumFractionDigits: 2 }).format(v));
/* What someone typed into a money or number field. Empty stays empty. */
export const typed = s => { const t = String(s).replace(/[^\d.-]/g, ''); if (t === '' || t === '-' || t === '.') return null; const n = parseFloat(t); return Number.isFinite(n) ? n : null; };

const pad = n => String(n).padStart(2, '0');
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = iso => { const [y, m, d] = String(iso).split('-').map(Number); return y && m && d ? new Date(y, m - 1, d) : null; };
export const addDays = (iso, days) => { const d = parse(iso); if (!d) return ''; d.setDate(d.getDate() + (+days || 0)); return today(d); };
export const longDate = iso => parse(iso)?.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' }) ?? '';
export const shortDate = iso => parse(iso)?.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' }) ?? '';
export const clock = s => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
export const uid = () => crypto.getRandomValues(new Uint32Array(2)).reduce((a, n) => a + n.toString(36), '').slice(0, 10);
export const plural = (n, one, many = one + 's') => `${count(n)} ${n === 1 ? one : many}`;
/* The first sentence of a longer text. */
export const first = t => String(t ?? '').match(/^.*?[.!?](?=\s|$)/)?.[0] ?? String(t ?? '');
/* A name at the end of a sentence. "Cooling Ltd." already brings its own full stop. */
export const ended = t => (/[.!?]$/.test(String(t).trim()) ? String(t).trim() : `${String(t).trim()}.`);
/* Whole days from today to a date: 0 is today, below 0 is past. */
export const daysTo = iso => { const d = parse(iso), t = parse(today()); return d ? Math.round((d - t) / 864e5) : null; };
/* How long an open quotation is still valid, in words. Nothing while there is plenty of time, or once it is decided. */
export function validity(q) {
  if (!q.validDays || !/^(draft|presented|sent)$/.test(q.status)) return ''; const n = daysTo(addDays(q.date, q.validDays)); if (n === null || n > 7) return '';
  return n < 0 ? `Expired ${plural(-n, 'day')} ago` : n === 0 ? 'Expires today' : `Expires in ${plural(n, 'day')}`;
}
