/* The projection model. Illustrative arithmetic on editable assumptions, not a forecast.
   Nothing is rounded between steps; only the display rounds. Money is in cents. */
import { cents, clamp } from './money.js';

export const FIELDS = [
  { id: 'cpc', name: 'Average cost per click', kind: 'money', min: 1, max: 60, step: 0.5, help: 'What one visit from an ad costs.' },
  { id: 'conv', name: 'Landing page conversion rate', kind: 'percent', min: 0.5, max: 30, step: 0.5, help: 'Visitors who call or send the form.' },
  { id: 'qual', name: 'Qualified leads', kind: 'percent', min: 5, max: 100, step: 1, help: 'Leads in your area who need work you do.' },
  { id: 'close', name: 'Leads that become customers', kind: 'percent', min: 1, max: 100, step: 1, help: 'Qualified leads who book and pay.' },
  { id: 'value', name: 'Average job value', kind: 'money', min: 100, max: 20000, step: 100, help: 'Averaged over repairs, tune-ups and replacements.' },
];
export const SCENARIOS = [['conservative', 'Conservative'], ['moderate', 'Moderate'], ['optimistic', 'Optimistic']];

export function project(budgetCents, a, rate = 1) {
  const cpc = cents(a.cpc, rate), budget = Math.max(0, budgetCents);
  const clicks = cpc > 0 ? budget / cpc : 0;
  const leads = clicks * clamp(a.conv, 0, 100) / 100;
  const qualified = leads * clamp(a.qual, 0, 100) / 100;
  const customers = qualified * clamp(a.close, 0, 100) / 100;
  const revenue = customers * cents(a.value, rate);
  return { budget, clicks, leads, qualified, customers, revenue, perLead: leads > 0 ? budget / leads : null, perCustomer: customers > 0 ? budget / customers : null };
}
/* Running total over a year at a steady monthly rate. */
export const yearly = monthly => Array.from({ length: 13 }, (_, m) => monthly * m);
