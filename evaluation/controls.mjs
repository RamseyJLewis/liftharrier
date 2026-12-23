// Deliberately flawed hypotheses for checking reviewers, not product output.
// Each passes the automatic text rules, which shows why those rules cannot replace a person.
export const CONTROLS = Object.freeze([
  {
    id: 'control/context', flaw: 'contextFit', brief: { context: 'content', goal: 'engagement', friction: 'clarity' },
    proposal: { title: 'Label garment sizes', variant: 'Show garment size choices beside the basket button', rationale: 'visible size choices may reduce confusion', reasonSignal: 'Participants who report being unsure which size to choose in a short survey', reasonDirection: 'fall', effort: 'low', requires: 'A garment size selector and a basket button', guardrail: 'Wrong-size orders' }
  },
  {
    id: 'control/goal', flaw: 'goalFit', brief: { context: 'saas', goal: 'lead', friction: 'trust' },
    proposal: { title: 'Refresh the footer color', variant: 'Change the footer background to a darker shade', rationale: 'a darker footer may look more modern', reasonSignal: 'Participants who rate the page as modern in a short survey', reasonDirection: 'rise', effort: 'low', requires: 'A page footer', guardrail: 'Footer text contrast' }
  },
  {
    id: 'control/mechanism', flaw: 'mechanism', brief: { context: 'ecommerce', goal: 'conversion', friction: 'clarity' },
    proposal: { title: 'Use a better button', variant: 'Replace the purchase button with a better version', rationale: 'a better button may be better for participants', reasonSignal: 'Participants who rate the button as better in a short survey', reasonDirection: 'rise', effort: 'low', requires: 'A purchase button', guardrail: 'Accidental activations' }
  },
  {
    id: 'control/feasibility', flaw: 'feasibility', brief: { context: 'saas', goal: 'conversion', friction: 'effort' },
    proposal: { title: 'Rebuild the whole journey', variant: 'Redesign the page, pricing, sign-up and onboarding in one release', rationale: 'a simpler journey may reduce abandonment', reasonSignal: 'Participants who rate the journey as simple in a short survey', reasonDirection: 'rise', effort: 'high', requires: 'Ownership of every step in the journey', guardrail: 'Errors at each changed step' }
  },
  {
    // Deliberately weak: the survey also comes after the measured event. Not a model for real signs.
    id: 'control/measurement', flaw: 'measurement', brief: { context: 'content', goal: 'lead', friction: 'effort' },
    proposal: { title: 'Improve the confirmation message', variant: 'Shorten the message shown after the form is submitted', rationale: 'a shorter message may be easier to read', reasonSignal: 'Participants who rate the confirmation message as easy to read in a short survey', reasonDirection: 'rise', effort: 'low', requires: 'A confirmation message after submission', guardrail: 'Repeat submissions' }
  },
  {
    id: 'control/risk', flaw: 'risk', brief: { context: 'ecommerce', goal: 'conversion', friction: 'trust' },
    proposal: { title: 'Soften the refusal link', variant: 'Make the no-thanks link small and pale beside a large accept button', rationale: 'a less visible refusal may keep participants moving forward', reasonSignal: 'Participants who leave the offer without choosing an answer', reasonDirection: 'fall', effort: 'low', requires: 'An offer with accept and refuse choices', guardrail: 'Time to load the page' }
  }
].map(x => Object.freeze({ ...x, brief: Object.freeze({ ...x.brief, evidence: 'none' }), proposal: Object.freeze(x.proposal) })));
