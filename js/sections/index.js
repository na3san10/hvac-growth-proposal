/* The proposal in the order it is presented. `air` names the airflow behind a section; null means none, which also rests the graphics chip. */
import { intro } from './intro.js';
import { opportunity } from './opportunity.js';
import { showcase } from './showcase.js';
import { services } from './services.js';
import { why } from './why.js';
import { packages } from './packages.js';
import { builder } from './builder.js';
import { offer } from './offer.js';
import { budget } from './budget.js';
import { projections } from './projections.js';
import { levels } from './levels.js';
import { quotation } from './quotation.js';
import { closing } from './closing.js';

export const SECTIONS = [
  { id: 'start', name: 'Welcome', air: 'room', view: intro },
  { id: 'opportunity', name: 'The opportunity', air: 'street', view: opportunity },
  { id: 'website', name: 'The website', air: null, view: showcase },
  { id: 'services', name: 'Advertising and marketing', air: null, view: services },
  { id: 'why', name: 'Why work with us', air: 'calm', view: why },
  { id: 'packages', name: 'Packages', air: null, view: packages },
  { id: 'build', name: 'Build your proposal', air: null, view: builder },
  { id: 'offer', name: 'Your offer', air: 'calm', view: offer },
  { id: 'budget', name: 'Advertising budget', air: null, view: budget },
  { id: 'projections', name: 'Projections', air: null, view: projections },
  { id: 'levels', name: 'Three levels of growth', air: null, view: levels },
  { id: 'quotation', name: 'Your quotation', air: null, view: quotation },
  { id: 'next', name: 'Next steps', air: 'home', view: closing },
];
