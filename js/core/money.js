/* The pricing engine. Pure functions, no page access, tested in tests/money.test.mjs.
   Every amount that leaves this file is a whole number of cents in the currency on screen.
   One-time and monthly amounts travel in separate objects and are never added together. */

const num = v => (Number.isFinite(+v) ? +v : 0);
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, num(v)));

/* A quotation stores its amounts in the currency it was written in (quote.base).
   Showing it in the other currency multiplies by the rate the user typed, never by a built-in one. */
export const converted = q => !!q.currency && q.currency !== q.base;
export const rateOf = q => (converted(q) ? (num(q.rate) > 0 ? num(q.rate) : null) : 1);
export const cents = (amount, rate = 1) => Math.max(0, Math.round(num(amount) * rate * 100 + 1e-7));

/* Splits a total over weights in whole cents. The parts always add up to exactly the total. */
export function spread(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!sum || !total) return weights.map(() => 0);
  const raw = weights.map(w => (total * w) / sum), out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return out;
}

/* A discount never takes more than the eligible services cost, so a price cannot go below zero. */
export function discountCents(d, eligible, rate = 1) {
  if (!d || eligible <= 0) return 0;
  const off = d.type === 'fixed' ? cents(d.value, rate) : Math.round((eligible * clamp(d.value, 0, 100)) / 100 + 1e-7);
  return Math.min(eligible, off);
}

/* The same discount said the other way round: a fixed amount as a percentage and back. */
export const discountPercent = (off, eligible) => (eligible > 0 ? (off / eligible) * 100 : 0);

export const isOn = l => !!l.on && !l.optional;
export const isOptional = l => !!l.on && !!l.optional;
/* A service without a price is not free: until someone enters a price, or says it is free, it is shown as still to be confirmed. */
export const needsPrice = l => !!l.ask && !l.free && !cents(l.once) && !cents(l.monthly);

/* One stream of money (one-time or monthly): list price, package saving, discount, tax, total.
   `list` is every service at its own price, `gross` is what is left after the package saving, and a discount comes off that. */
function stream(lines, key, discount, taxes, rate, deal) {
  const list = lines.reduce((a, l) => a + l[key], 0), inDeal = lines.map(l => (deal?.ids.includes(l.id) ? l[key] : 0)), pack = Math.min(deal?.[key] ?? 0, inDeal.reduce((a, b) => a + b, 0));
  const cut = spread(pack, inDeal), price = lines.map((l, i) => l[key] - cut[i]), gross = list - pack;
  const eligible = lines.map((l, i) => (l.discountable ? price[i] : 0)), pool = eligible.reduce((a, b) => a + b, 0);
  const off = discountCents(discount, pool, rate), share = spread(off, eligible);
  const net = gross - off;
  const taxable = lines.reduce((a, l, i) => a + (l.taxable ? price[i] - share[i] : 0), 0);
  const tax = (taxes || []).filter(t => num(t.rate) > 0).map(t => ({ label: t.label || 'Tax', rate: num(t.rate), amount: Math.round((taxable * num(t.rate)) / 100 + 1e-7) }));
  const taxTotal = tax.reduce((a, t) => a + t.amount, 0);
  return { list, pack, gross, eligible: pool, off, percent: discountPercent(off, pool), net, taxable, tax, taxTotal, total: net + taxTotal, share };
}

export function compute(q) {
  /* Without a typed rate nothing is converted and nothing is relabelled: everything stays in the currency it was written in. */
  const missing = rateOf(q) === null, rate = missing ? 1 : rateOf(q);
  const all = (q.lines || []).map(l => {
    const qty = l.countable ? Math.max(0, Math.round(num(l.qty))) : 1;
    const unitOnce = cents(l.once, rate), unitMonthly = cents(l.monthly, rate);
    return { ...l, qty, unitOnce, unitMonthly, once: unitOnce * qty, monthly: unitMonthly * qty, discountable: l.discountable !== false, taxable: l.taxable !== false };
  });
  const lines = all.filter(isOn), extras = all.filter(isOptional);
  const deal = q.deals ? dealIn(q, rate) : null, once = stream(lines, 'once', q.discount?.once, q.taxes, rate, deal), monthly = stream(lines, 'monthly', q.discount?.monthly, q.taxes, rate, deal);
  const sum = (list, key) => list.reduce((a, l) => a + l[key], 0), group = g => lines.filter(l => l.group === g);
  /* Advertising money goes to Google and Meta. It counts only for a platform that is part of the proposal, and is never discounted or taxed here. */
  const has = id => lines.some(l => l.id === id);
  const google = has('google') ? cents(q.ads?.google, rate) : 0, meta = has('meta') ? cents(q.ads?.meta, rate) : 0;
  const costs = (q.expenses || []).map(e => ({ ...e, cents: cents(e.amount, rate) }));
  const costsOnce = costs.filter(e => e.every === 'once').reduce((a, e) => a + e.cents, 0), costsMonthly = costs.filter(e => e.every !== 'once').reduce((a, e) => a + e.cents, 0);
  return {
    currency: missing ? q.base : q.currency || q.base, rate, converted: converted(q) && !missing, needsRate: missing,
    all, lines, extras, once, monthly, deal, unpriced: all.filter(l => l.on && needsPrice(l)),
    /* When a fee starts later than the work, the words for it. The package's own words come first. */
    note: deal?.note || lines.find(l => l.note)?.note || '',
    split: {
      website: sum(group('web'), 'once'), setup: sum(lines.filter(l => l.group !== 'web'), 'once'),
      management: sum(group('ads'), 'monthly'), other: sum(lines.filter(l => l.group !== 'ads'), 'monthly'),
    },
    ads: { google, meta, total: google + meta },
    costs, costsOnce, costsMonthly,
    initial: { us: once.total, others: costsOnce, total: once.total + costsOnce },
    month: { us: monthly.total, platforms: google + meta, others: costsMonthly, total: monthly.total + google + meta + costsMonthly },
    optional: { once: sum(extras, 'once'), monthly: sum(extras, 'monthly') },
  };
}

/* The services in a package with their prices. A package price below the sum of its services leaves them at their own prices, and dealIn() takes off
   the difference. A price above the sum is shared out over the services, so the quotation still adds up line by line. */
export function packageLines(pack, lines) {
  const picked = lines.flatMap(l => {
    const want = pack.has[l.id]; if (!want) return [];
    const tier = l.tiers?.find(t => t.id === (want.tier ?? l.tier)) ?? l.tiers?.[0], list = tier ?? l.list ?? l;
    return [{ id: l.id, tier: tier?.id ?? null, qty: l.countable ? Math.max(1, num(want.qty) || 1) : 1, once: num(list.once), monthly: num(list.monthly) }];
  });
  for (const key of ['once', 'monthly']) {
    const target = ownPrice(pack, key); if (target === null) continue;
    const now = picked.map(p => cents(p[key]) * p.qty), sum = now.reduce((a, b) => a + b, 0);
    if (!picked.length || sum >= target) continue;
    if (!sum) { (picked.find(p => p.qty === 1) ?? picked[0])[key] = target / 100; continue; }
    const parts = spread(target, now), units = picked.map((p, i) => Math.round(parts[i] / p.qty)), rest = target - units.reduce((a, u, i) => a + u * picked[i].qty, 0);
    const heavy = picked.map((p, i) => [p.qty === 1 ? units[i] : -1, i]).sort((a, b) => b[0] - a[0])[0];
    if (heavy[0] >= 0) units[heavy[1]] = Math.max(0, units[heavy[1]] + rest);
    picked.forEach((p, i) => { p[key] = units[i] / 100; });
  }
  return picked;
}
const ownPrice = (pack, key) => { const v = pack[key]; return v === null || v === undefined || v === '' ? null : cents(v); };
const sumOf = (picked, key, rate) => picked.reduce((a, l) => a + cents(l[key], rate) * l.qty, 0);
const saving = (pack, picked, key, rate) => { const own = ownPrice(pack, key); return own === null || own >= sumOf(picked, key, 1) ? 0 : Math.max(0, sumOf(picked, key, rate) - cents(pack[key], rate)); };
export function packagePrice(pack, lines, rate = 1) {
  const p = packageLines(pack, lines), save = { once: saving(pack, p, 'once', rate), monthly: saving(pack, p, 'monthly', rate) };
  return { once: sumOf(p, 'once', rate) - save.once, monthly: sumOf(p, 'monthly', rate) - save.monthly, count: p.length, save };
}
/* The package whose lower price applies: every service in it that costs something is switched on, however that came about. Leaving out something
   that was free anyway never raises the price. With two such packages, the one with more services. */
export function dealIn(q, rate = 1) {
  let best = null;
  for (const pack of q.packages ?? []) {
    const want = packageLines(pack, q.lines), save = { once: saving(pack, want, 'once', rate), monthly: saving(pack, want, 'monthly', rate) }; if (!save.once && !save.monthly) continue;
    const all = want.filter(w => cents(w.once) || cents(w.monthly)).every(w => { const l = q.lines.find(x => x.id === w.id); return isOn(l) && (!w.tier || l.tier === w.tier) && (!l.countable || num(l.qty) >= w.qty); });
    if (all && (!best || want.length > best.ids.length)) best = { id: pack.id, name: pack.name, note: pack.note ?? '', ids: want.map(w => w.id), ...save };
  }
  return best;
}
/* True while the switched-on services are exactly the ones the package describes. */
export function matchesPackage(pack, lines) {
  const want = packageLines(pack, lines), on = lines.filter(isOn);
  return want.length === on.length && want.every(w => { const l = on.find(x => x.id === w.id); return l && (!w.tier || l.tier === w.tier) && (!l.countable || num(l.qty) === w.qty) && cents(l.once) === cents(w.once) && cents(l.monthly) === cents(w.monthly); });
}

/* Payment schedule over the one-time total. The last part takes the rounding, so it always adds up. */
export function payments(total, parts) {
  const rows = (parts || []).filter(p => num(p.percent) > 0), whole = rows.reduce((a, p) => a + num(p.percent), 0);
  let used = 0;
  return { complete: Math.abs(whole - 100) < 0.001, whole, rows: rows.map((p, i) => { const amount = i === rows.length - 1 && Math.abs(whole - 100) < 0.001 ? total - used : Math.round((total * num(p.percent)) / 100); used += amount; return { ...p, percent: num(p.percent), amount }; }) };
}
