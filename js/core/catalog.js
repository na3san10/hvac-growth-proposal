/* The services, packages, assumptions and settings of this proposal. */
import { today, uid } from './format.js';

export const GROUPS = [
  { id: 'web', name: 'Website', note: 'Built once, yours to keep.' },
  { id: 'ads', name: 'Advertising management', note: 'Our fee for running the campaigns. The advertising budget is separate.' },
  { id: 'extra', name: 'Growth and care', note: 'What keeps the website and the campaigns improving.' },
  { id: 'custom', name: 'Custom services', note: 'Anything this client needs that is not on the list.' },
];

const LIST = '1';
const VALID = 'A valid lead is a homeowner who came from your ads, is in your service area, agreed to be contacted, gave a real phone number, and is not a repeat from the last 90 days.';

const service = (id, group, name, desc, more) => ({ id, group, name, desc, includes: [], once: 0, monthly: 0, qty: 1, countable: false, ...more });
const ask = (id, group, name, desc, more) => service(id, group, name, desc, { ask: true, ...more });
const level = (id, name, includes) => ({ id, name, once: 0, monthly: 0, includes });
export const CATALOG = [
  service('site', 'web', 'Custom HVAC website', 'Designed around the way homeowners look for heating and cooling help.', { once: 1000, includes: ['Up to 5 pages', 'Service and service area pages', 'Click-to-call on every page'] }),
  service('contact', 'web', 'Contact form', 'A short form that reaches your inbox.', { includes: ['Checks each answer before sending', 'Works on every screen'] }),
  service('mobile', 'web', 'Mobile optimization', 'A phone version designed for one hand, not a shrunken desktop page.', { includes: ['Thumb-sized buttons', 'Fast on a mobile connection'] }),
  ask('pages', 'web', 'Extra website pages', 'More services, more towns, or a page for your team.', { countable: true, unit: 'page', max: 40, includes: ['Written, designed and linked'] }),
  ask('landing', 'web', 'Additional landing pages', 'One page for one offer, made for people arriving from an ad.', { countable: true, unit: 'page', max: 20, includes: ['One offer and one clear action', 'Connected to lead tracking'] }),
  ask('quoteform', 'web', 'Quotation request form', 'Asks what a technician needs to know before calling back.', { includes: ['Type of job, equipment and postal code', 'Clear next step after sending'] }),
  ask('feature', 'web', 'Additional functionality', 'Online booking, a financing calculator or a customer area.', { countable: true, unit: 'feature', max: 10, includes: ['Scoped with you before work begins'] }),

  service('meta', 'ads', 'Meta Ads management', 'Facebook and Instagram, for people who will need you soon.', {
    monthly: 500, note: `The monthly ads fee starts only after your first valid lead. ${VALID}`,
    includes: ['Ads on Facebook and Instagram in your service area', 'A quote page made for the ads', 'Each lead checked, then emailed to you', 'A short report every week', 'You own the ad account and pay the ad budget from it', 'A $200 limit on ad spending until the first valid lead'] }),
  ask('google', 'ads', 'Google Ads management', 'Your company in front of people who are searching for help right now.', {
    tier: 'growth', tiers: [
      level('focused', 'Focused', ['Search campaigns for up to 2 services', 'Your service area only', 'Call and form tracking']),
      level('growth', 'Growth', ['Search campaigns for up to 5 services', 'Emergency and high-intent keywords', 'Call-focused ads', 'Call and form tracking']),
      level('full', 'Full coverage', ['Every service and season', 'Local service targeting by town', 'Call-focused ads', 'Weekly search term review']),
    ] }),
  ask('retarget', 'ads', 'Retargeting campaigns', 'A reminder for people who visited but did not call.', { includes: ['Website visitors on Facebook and Instagram', 'Frequency limits, so it never nags'] }),

  service('care', 'extra', 'Website care', 'Your website kept online and up to date.', { monthly: 100, includes: ['Hosting', 'Up to 1 hour of small updates each month'] }),
  service('chatbot', 'extra', 'AI chatbot', 'Answers visitors and takes requests, on a website we built and look after.', { once: 400, monthly: 100, needs: ['site', 'care'],
    includes: ['Answers only from information you approve', 'Takes quote, repair and refund requests', 'Says it is an AI assistant', 'Never gives final prices or confirms bookings'] }),
  ask('track', 'extra', 'Lead tracking and analytics', 'Know which ad, page or search brought each call.', {
    tier: 'leads', tiers: [level('basic', 'Basic analytics', ['Visits, sources and popular pages']), level('leads', 'Lead tracking', ['Calls and forms tied to their source', 'Conversion tracking for ads'])] }),
  ask('lpo', 'extra', 'Landing page optimization', 'Small, measured changes that turn more visitors into calls.', { includes: ['One planned test each month', 'Changes kept only when the numbers support them'] }),
  ask('seo', 'extra', 'SEO optimization', 'Help Google understand what you do and where you do it.', {
    tier: 'foundations', tiers: [level('foundations', 'Foundations', ['Titles, structure and speed', 'Service and location pages marked up']), level('ongoing', 'Ongoing', ['Everything in Foundations', 'New content each month', 'Local search monitoring'])] }),
  ask('gbp', 'extra', 'Google Business Profile optimization', 'The panel people see on Google Maps, complete and up to date.', {
    tier: 'setup', tiers: [level('setup', 'Setup', ['Services, areas, hours and photos', 'A simple way to ask customers for reviews']), level('managed', 'Managed', ['Everything in Setup', 'Monthly posts and photo updates'])] }),
  ask('report', 'extra', 'Monthly reporting', 'What was spent, what came in, and what happens next.', {
    tier: 'summary', tiers: [level('summary', 'Summary', ['One clear page each month', 'Spend, leads and cost per lead']), level('advanced', 'Advanced', ['Results by service and town', 'Lead outcomes and next steps', 'A monthly call to go through it'])] }),
  ask('optimize', 'extra', 'Ongoing optimization', 'A standing hour with your numbers, so good months are repeated.', { includes: ['Budget moved to what works', 'Seasonal planning'] }),
  ask('creative', 'extra', 'Additional creative assets', 'Fresh ads and visuals, sized for every placement.', { countable: true, unit: 'set', max: 12, includes: ['One idea in every size it needs', 'Uses your own photos where possible'] }),
];

/* `has` lists the services in a package. once and monthly are null while the price is simply the sum of those services.
   A lower price of its own shows as a saving for as long as every service in it is in the proposal; see dealIn() in money.js. */
export const PACKAGES = [
  { id: 'starter', name: 'Starter', promise: 'Establish your presence', forWho: 'For HVAC businesses that want a professional website people can trust.', once: null, monthly: null, streams: 1, note: '',
    has: { site: {}, mobile: {}, contact: {} }, points: ['Professional website, up to 5 pages', 'Mobile optimization', 'Contact form'] },
  { id: 'growth', name: 'Growth', promise: 'Generate more opportunities', forWho: 'For businesses ready to actively bring in new customers.', once: null, monthly: null, streams: 3, note: `The monthly ads fee starts only after your first valid lead. ${VALID}`,
    has: { site: {}, mobile: {}, contact: {}, meta: {} }, points: ['Everything in Starter', 'Facebook and Instagram ads, managed', 'A quote page made for the ads', 'Leads checked and emailed to you', 'A report every week'] },
  { id: 'premium', name: 'Premium', promise: 'The full package', forWho: 'For businesses that want one team running all of it.', once: 1200, monthly: 550, streams: 6, note: `The full package’s monthly fee starts only after your first valid lead. ${VALID}`,
    has: { site: {}, mobile: {}, contact: {}, meta: {}, care: {}, chatbot: {} }, points: ['Everything in Growth', 'AI chatbot for questions and requests', 'Website hosting', 'Up to 1 hour of small updates a month'] },
];

export const isFirst = () => false, refreshList = s => s;

export const STATUSES = [['draft', 'Draft'], ['presented', 'Presented'], ['sent', 'Sent'], ['accepted', 'Accepted'], ['declined', 'Declined']];
export const NEXT_STEPS = [
  { name: 'Approve the proposal', text: 'Tell us you are happy with the direction and the investment.' },
  { name: 'Finalize the scope and agreement', text: 'We put the details in writing for both sides to review.' },
  { name: 'Complete onboarding', text: 'Photos, services, service areas and access to your accounts.' },
  { name: 'Begin development and campaign setup', text: 'You see the website and the ads before anyone else does.' },
  { name: 'Launch and optimize', text: 'We go live, measure, and improve from real numbers.' },
];
export const ASSUMPTIONS = {
  conservative: { cpc: 13, conv: 6, qual: 50, close: 30, value: 2000 },
  moderate: { cpc: 11, conv: 8, qual: 60, close: 35, value: 2400 },
  optimistic: { cpc: 8, conv: 12, qual: 70, close: 45, value: 3000 },
};
export const PRINCIPLES = [
  { name: 'Customized solutions', text: 'Built around your services, your towns and your seasons.' },
  { name: 'Transparent pricing', text: 'Every line is on the table. Ad spend goes straight to Google and Meta.' },
  { name: 'Measurable performance', text: 'Calls and forms are tied to the campaign that brought them.' },
  { name: 'Professional execution', text: 'The website you just used is the standard we work to.' },
  { name: 'Ongoing optimization', text: 'Launch is the first measurement, not the last step.' },
  { name: 'Clear communication', text: 'Plain language, one point of contact, no surprises.' },
  { name: 'Focused on growth', text: 'We judge the work by booked jobs, not by clicks.' },
];

const copy = v => JSON.parse(JSON.stringify(v));
export const newSettings = () => copy({
  brand: { name: "Leadshore", logo: '', accent: '#9fd8c3', email: "", phone: "", web: "", address: '', about: '', footer: '' },
  prefix: 'Q', currency: 'CAD', validDays: 0, taxes: [], terms: {}, payment: [], nextSteps: NEXT_STEPS, principles: PRINCIPLES, proof: [],
  list: LIST, catalog: CATALOG, packages: PACKAGES, assumptions: ASSUMPTIONS, ads: { google: 1500, meta: 800 },
  timer: { on: false, minutes: 45 }, askBack: true, lastBackup: '',
});

export const newRef = () => 'Preview';

/* One line in a quotation. It carries its own prices and words, so later changes to the defaults never touch an old quotation. */
export function lineFrom(s) {
  const t = s.tiers?.find(x => x.id === s.tier) ?? s.tiers?.[0], price = t ?? s;
  return { ...copy(s), tier: t?.id ?? null, once: price.once, monthly: price.monthly, list: { once: price.once, monthly: price.monthly }, includes: copy(t?.includes ?? s.includes), on: false, optional: false, discountable: true, taxable: true };
}
export function newQuote(settings, quotes, client = {}) {
  return copy({
    id: uid(), ref: newRef(settings, quotes), status: 'draft', created: Date.now(), updated: Date.now(), date: today(), validDays: settings.validDays,
    client: { company: '', contact: '', email: '', phone: '', area: '', ...client },
    base: settings.currency, currency: settings.currency, rate: null, packageId: null,
    lines: settings.catalog.map(lineFrom), packages: settings.packages, deals: true,
    discount: { once: { type: 'percent', value: 0 }, monthly: { type: 'percent', value: 0 } },
    taxes: settings.taxes, ads: settings.ads, expenses: [], priorities: [],
    projection: { linked: true, budget: settings.ads.google, active: 'moderate', scenarios: settings.assumptions },
    payment: settings.payment, terms: settings.terms, nextSteps: settings.nextSteps, requirements: '', notes: '', internal: '',
  });
}
