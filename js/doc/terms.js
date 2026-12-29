/* The editable terms of a proposal. They start empty on purpose: nothing legal is invented.
   `sample` is wording the user can choose to insert and then change. */
export const TERMS = [
  { id: 'schedule', name: 'Payment schedule', hint: 'How and when invoices are due.', sample: 'One-time fees are invoiced in the parts shown above. Monthly fees are invoiced at the start of each month, beginning when the service goes live or, where this proposal says so, after the first valid lead. Invoices are due within 14 days.' },
  { id: 'timeline', name: 'Project timeline', hint: 'How long the work takes and what it depends on.', sample: 'The website is planned for 4 to 6 weeks from the day we receive the content, photos and approvals listed at onboarding. Campaigns start after the website and tracking are tested.' },
  { id: 'revisions', name: 'Revision limits', hint: 'How many rounds of changes are included.', sample: 'Two rounds of revisions are included for each page design. Further changes are quoted before any work begins.' },
  { id: 'scope', name: 'Advertising management scope', hint: 'What managing the ads covers, and what it does not.', sample: 'Management covers campaign setup, keywords, ads, bids and reporting. Advertising spend is paid by the client directly to Google or Meta and is not included in our fees. Results depend on the market, the season and the budget, and are not guaranteed.' },
  { id: 'cancel', name: 'Cancellation terms', hint: 'How either side can stop the monthly services.', sample: 'Monthly services can be cancelled by either side with 30 days of written notice. Work completed up to that date is payable. The client keeps ownership of its website and advertising accounts.' },
];
