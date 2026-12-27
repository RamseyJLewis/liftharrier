// Optional context for a brief. Fixed choices only, so no page text, name or number can enter.
// Answers are self-reported and never checked. They change which templates are picked, and add an
// invented example and specific checks. They do not change template wording, metrics or evidence.
// With no answers, the ideas are the same as without this file.
const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };

// Invented offers used for examples. No real company, page or result is behind any of them.
const OFFERS = freeze({
  clothing: {
    context: 'ecommerce', label: 'Clothing or shoes', thing: 'a rain jacket',
    cta: { conversion: 'Add jacket to basket', lead: 'Email me when my size is back' }, benefit: 'Stays dry on a full day of walking',
    after: { conversion: 'You can check size and delivery before you pay.', lead: 'We send one email when your size is back in stock.' },
    reassure: { conversion: 'Unworn items can be sent back under our returns policy.', lead: 'We do not add you to a newsletter.' }, info: 'size and fit advice', step: 'an account sign-in before the basket',
    field: 'a phone number', use: 'stock alert', detail: 'fabric care instructions', proof: 'a genuine buyer review that mentions fit', sections: 'Fit, Fabric, Delivery',
    options: 'Choose a size and color', chosen: 'size M in blue', compare: 'warmth, weight and waterproofing', terms: 'the delivery time and the return period',
    topics: 'Fit, Warmth, Quality', photo: 'the jacket worn by people of different heights', spec: 'Waterproof rating', watch: { conversion: 'Returns because of size or fit', engagement: 'Visitors who open size advice several times and still leave unsure of their size', lead: null }
  },
  electronics: {
    context: 'ecommerce', label: 'Electronics or appliances', thing: 'headphones',
    cta: { conversion: 'Add headphones to basket', lead: 'Ask for a business quote' }, benefit: 'Softens train noise on a daily commute',
    after: { conversion: 'You can check delivery and warranty before you pay.', lead: 'A colleague replies by email with a quote.' },
    reassure: { conversion: 'The warranty terms are shown before you pay.', lead: 'A quote does not commit you to buying.' }, info: 'compatibility and what is in the box', step: 'an accessories screen before the basket',
    field: 'a job title', use: 'quote', detail: 'the full technical data', proof: 'a genuine buyer review that mentions battery life', sections: 'Compatibility, Battery, Warranty',
    options: 'Choose a color and plug type', chosen: 'black with a European plug', compare: 'battery life, weight and noise reduction', terms: 'the delivery time and the return period',
    topics: 'Sound, Comfort, Battery', photo: 'the headphones beside everyday objects for scale', spec: 'Battery life', watch: { conversion: 'Returns because the product did not work with the buyer\'s device', engagement: 'Questions to support about compatibility that the page should answer', lead: 'Quote requests from private buyers' }
  },
  consumable: {
    context: 'ecommerce', label: 'Food, beauty or refills', thing: 'coffee beans',
    cta: { conversion: 'Add coffee to basket', lead: 'Email me when it is back' }, benefit: 'Mild taste for filter machines',
    after: { conversion: 'You can change quantity and delivery before you pay.', lead: 'We send one email when it is back in stock.' },
    reassure: { conversion: 'You can pause a repeat order from your account.', lead: 'We do not add you to a newsletter.' }, info: 'ingredients, pack size and price per unit', step: 'a repeat-order question before the basket',
    field: 'a date of birth', use: 'stock alert', detail: 'the story of the producer', proof: 'a genuine buyer review that mentions taste', sections: 'Taste, Ingredients, Delivery',
    options: 'Choose a grind and pack size', chosen: 'whole beans in the large pack', compare: 'strength, origin and grind', terms: 'the delivery time and whether opened packs can be returned',
    topics: 'Taste, Freshness, Packaging', photo: 'the pack beside a cup for scale', spec: 'Allergen details', watch: { conversion: 'Unwanted repeat orders', engagement: null, lead: null }
  },
  'self-serve': {
    context: 'saas', label: 'Product people can start using alone', thing: 'a team planning tool',
    cta: { conversion: 'Start a free trial', lead: 'Email me the setup guide' }, benefit: 'See who is working on what in one shared plan',
    after: { conversion: 'You choose a password, then open an empty project.', lead: 'We email the guide once.' },
    reassure: { conversion: 'The trial ends by itself unless you choose a plan.', lead: 'We do not add you to a newsletter.' }, info: 'the price after the trial and the plan limits', step: 'a company-size question before the trial starts',
    field: 'a phone number', use: 'setup guide', detail: 'the full list of integrations', proof: 'an approved quote from a team of similar size', sections: 'Planning, Reporting, Pricing',
    summary: 'A shared planning tool for small teams: what it does, what it costs and how to start.', tour: 'See how a team plans its week',
    billing: 'the trial length, the price afterwards and how to cancel', spec: 'Storage limits', security: 'where data is stored, who can open it and how it is backed up',
    customer: 'how a small agency plans its week', feature: 'weekly planning', watch: { conversion: 'Trials that nobody uses after sign-up', engagement: 'Visitors who open many sections and still ask support what the product does', lead: 'Guide requests from people who never open the product' }
  },
  'sales-led': {
    context: 'saas', label: 'Product sold through a demo', thing: 'payroll software',
    cta: { conversion: 'Book a payroll demo', lead: 'Ask for a demo' }, benefit: 'Run payroll for several countries in one place',
    after: { conversion: 'You pick a time, then get a calendar invitation.', lead: 'A specialist replies by email to agree a time.' },
    reassure: { conversion: 'A demo does not commit you to buying.', lead: 'A demo does not commit you to buying.' }, info: 'who it suits and how pricing works', step: 'a questionnaire before the calendar opens',
    field: 'annual revenue', use: 'demo invitation', detail: 'the rollout timetable', proof: 'an approved customer example from the same industry', sections: 'Countries, Approvals, Integrations',
    summary: 'Payroll software for companies in several countries: what it covers, who it suits and how a demo works.', tour: 'See a payroll run from start to approval',
    billing: 'the contract length, what the price depends on and how to cancel', spec: 'Supported countries', security: 'who can see salaries, where data is stored and how access is logged',
    customer: 'how a retailer approves monthly payroll', feature: 'payroll approval', watch: { conversion: 'Demo requests that sales rejects, and missed demos', engagement: 'Questions to sales that the page should answer', lead: 'Demo requests that sales rejects, and missed demos' }
  },
  developer: {
    context: 'saas', label: 'Product for developers', thing: 'an address lookup service',
    cta: { conversion: 'Get a test key', lead: 'Ask an engineer' }, benefit: 'Check a postal address with one request',
    after: { conversion: 'You get a test key that works with sample data.', lead: 'An engineer replies by email.' },
    reassure: { conversion: 'A test key cannot create charges.', lead: 'Asking a question does not start a contract.' }, info: 'request limits and supported languages', step: 'a project form before the test key',
    field: 'a company address', use: 'reply', detail: 'the full list of error codes', proof: 'an approved example from a team that uses it', sections: 'Quick start, Limits, Pricing',
    summary: 'An address lookup service for developers: what it checks, its limits and how to send a first request.', tour: 'See a first request from start to finish',
    billing: 'the free request limit, the price above it and how to stop', spec: 'Request limits', security: 'how data is encrypted, how long it is kept and how access is logged',
    customer: 'how a courier checks addresses before delivery', feature: 'address checks', watch: { conversion: 'Test keys that never make a successful request', engagement: 'Visitors who open many documentation pages and still cannot find the request limits', lead: 'Questions that the documentation already answers' }
  },
  guide: {
    context: 'content', label: 'How-to guide or tutorial', thing: 'a bicycle repair guide',
    cta: { conversion: 'Get the next repair guide by email', lead: 'Send me the printable checklist' }, benefit: 'Repair a slipping chain with basic tools',
    after: { conversion: 'You get one guide a week and can stop at any time.', lead: 'We email the checklist once.' },
    reassure: { conversion: 'Every email has an unsubscribe link.', lead: 'We do not add you to a newsletter.' }, info: 'the tools and time needed', step: 'a topic survey before the sign-up',
    field: 'an age group', use: 'checklist', detail: 'the background theory', proof: 'a genuine reader comment about following the steps', sections: 'Tools, Steps, Common mistakes',
    summary: 'How to repair a slipping chain: the tools, the time it takes and each step.', next: 'Next: how to tell when a chain is worn',
    author: 'Written by a bicycle mechanic, last checked in March', source: 'the chain maker\'s manual', commercial: 'We earn a commission from the tool links on this page',
    watch: { conversion: 'Sign-ups that unsubscribe after the first emails', engagement: 'Readers who leave before the last step', lead: null }
  },
  comparison: {
    context: 'content', label: 'Review or comparison', thing: 'a comparison of standing desks',
    cta: { conversion: 'Email me when a desk price changes', lead: 'Send me the comparison table' }, benefit: 'Find a standing desk for a small room',
    after: { conversion: 'You get an email when a listed price changes.', lead: 'We email the table once.' },
    reassure: { conversion: 'Every email has an unsubscribe link.', lead: 'We do not add you to a newsletter.' }, info: 'the test criteria and the overall choice', step: 'a budget question before the sign-up',
    field: 'a phone number', use: 'table', detail: 'the notes for each test', proof: 'the published test method', sections: 'Overall choice, Small rooms, How we tested',
    summary: 'Standing desks compared by size, stability and noise, with a choice for small rooms.', next: 'Next: how to measure your room for a desk',
    author: 'Tested by our furniture editor, last checked in March', source: 'the measurements from the desk test', commercial: 'We earn a commission when you buy through these links',
    watch: { conversion: 'Sign-ups that unsubscribe after the first emails', engagement: 'Readers who follow a shop link without seeing how products were tested', lead: null }
  },
  news: {
    context: 'content', label: 'News or newsletter', thing: 'a local news story',
    cta: { conversion: 'Get the morning briefing', lead: 'Send me the event details' }, benefit: 'Local transport news before you leave home',
    after: { conversion: 'You get one email each weekday morning.', lead: 'We email the details once.' },
    reassure: { conversion: 'Every email has an unsubscribe link.', lead: 'We do not add you to a newsletter.' }, info: 'what changed and who it affects', step: 'an interests survey before the sign-up',
    field: 'a postal address', use: 'event details', detail: 'the timeline of earlier events', proof: 'the published corrections policy', sections: 'What changed, Who it affects, What happens next',
    summary: 'The bus timetable changes in May: which routes, from when and where to find the new times.', next: 'Next: which routes change in May',
    author: 'Written by our transport reporter, updated this morning', source: 'the published council decision', commercial: 'Paid for by a transport company',
    watch: { conversion: 'Sign-ups that unsubscribe after the first emails', engagement: 'Readers who open more stories but leave each one within seconds', lead: null }
  }
});

// Where the friction shows. fits lists the templates that act on it. ask and measure are ways to find
// out whether the problem exists before building anything.
const SYMPTOMS = freeze({
  'no-action': {
    friction: 'clarity', label: 'People read the page but do not act',
    fits: ['clarity/cta-copy', 'clarity/value-proposition', 'clarity/form-purpose', 'clarity/next-topic', 'clarity/tour-label'],
    ask: 'Show the page to a few people from the audience and ask what they would do next and what they expect to happen.',
    measure: 'Count the participants who see the main action, and how many of them use it.'
  },
  'wrong-choice': {
    friction: 'clarity', label: 'People pick the wrong link or option',
    fits: ['clarity/visual-hierarchy', 'clarity/product-options', 'clarity/comparison', 'clarity/section-links', 'clarity/tour-label'],
    ask: 'Give a few people one task on the page and note which link or option they try first.',
    measure: 'Count the participants who open one link or option and then quickly go back or change it.'
  },
  'not-understood': {
    friction: 'clarity', label: 'People do not understand what is offered',
    fits: ['clarity/value-proposition', 'clarity/page-summary', 'clarity/comparison', 'clarity/form-purpose', 'clarity/next-topic'],
    ask: 'Let a few people read the top of the page, then ask them to say in their own words what it offers and for whom.',
    measure: 'Count the participants who leave without scrolling or opening anything. That alone does not show why they left.'
  },
  'worried-terms': {
    friction: 'trust', label: 'People worry about cost, delivery or commitment',
    fits: ['trust/returns-terms', 'trust/billing-terms', 'trust/reassurance', 'trust/next-steps'],
    ask: 'Read support questions that arrived before a purchase or sign-up, and note which terms people ask about.',
    measure: 'Count the participants who open the terms, delivery or pricing page and do not come back.'
  },
  'doubts-claims': {
    friction: 'trust', label: 'People doubt the claims or the source',
    fits: ['trust/verified-proof', 'trust/authorship', 'trust/sources', 'trust/disclosure', 'trust/specification-source'],
    ask: 'Ask a few people which statement on the page they believe least, and what would change that.',
    measure: 'Count the participants who open the reviews, sources or company information before they decide.'
  },
  'worried-data': {
    friction: 'trust', label: 'People worry about privacy or security',
    fits: ['trust/data-use', 'trust/security-overview'],
    ask: 'Ask sales and support which privacy or security questions come up, and at which step.',
    measure: 'Count the participants who stop at the first field that asks for a personal detail.'
  },
  'unsure-fit': {
    friction: 'trust', label: 'People are unsure it suits them',
    fits: ['trust/product-photos', 'trust/review-topics', 'trust/customer-example', 'trust/verified-proof'],
    ask: 'Ask recent buyers or users what they were unsure about before they decided.',
    measure: 'Count the participants who open photos, reviews or examples more than once in a visit.'
  },
  'not-finished': {
    friction: 'effort', label: 'People start but do not finish',
    fits: ['effort/remove-step', 'effort/preserve-options', 'effort/fewer-fields'],
    ask: 'Watch a few people go through every step, and note where they pause or ask why something is needed.',
    measure: 'Count the participants who reach each step, and find the step with the largest drop.'
  },
  errors: {
    friction: 'effort', label: 'People make mistakes or repeat steps',
    fits: ['effort/form-guidance', 'effort/preserve-options', 'effort/image-controls'],
    ask: 'Watch a few people complete the task, and note each mistake and what they expected instead.',
    measure: 'Count the participants who see an error or repeat the same step, by field or control.'
  },
  hunting: {
    friction: 'effort', label: 'People scroll or search for information',
    fits: ['effort/key-information', 'effort/reachable-action', 'effort/readable-sections', 'effort/expandable-detail'],
    ask: 'Ask a few people to find one important fact on the page, and note where they look first.',
    measure: 'Count the participants who use site search, or scroll down and back up, before they act.'
  }
});

const DEVICES = freeze({
  phone: {
    label: 'Mostly phones', fits: ['effort/reachable-action', 'effort/expandable-detail', 'effort/image-controls', 'effort/fewer-fields', 'clarity/visual-hierarchy'],
    plan: 'Check the new version on small screens first, with large text and the on-screen keyboard open.'
  },
  computer: {
    label: 'Mostly computers', fits: ['clarity/comparison', 'trust/security-overview'],
    plan: 'Check the new version at common computer widths. Phone participants are still in the experiment unless you exclude them before launch, so check phones too.'
  },
  both: {
    label: 'Phones and computers', fits: [],
    plan: 'Compare results by device as a check only. Do not choose a version for one device unless you planned that before launch.'
  }
});

const ARRIVALS = freeze({
  ad: {
    label: 'An ad or campaign', fits: ['clarity/cta-copy', 'clarity/value-proposition', 'clarity/page-summary', 'clarity/form-purpose', 'trust/next-steps', 'trust/verified-proof'],
    plan: 'Keep the campaign, its audience and its wording the same during the experiment. Compare what the ad promises with what the top of the page says.'
  },
  search: {
    label: 'A search engine', fits: ['clarity/section-links', 'clarity/page-summary', 'clarity/comparison', 'trust/authorship', 'trust/sources', 'effort/key-information', 'effort/readable-sections'],
    plan: 'Keep the information that people searched for in both versions. Do not make other search changes during the experiment.'
  },
  returning: {
    label: 'They have visited before', fits: ['clarity/visual-hierarchy', 'clarity/next-topic', 'trust/specification-source', 'effort/preserve-options', 'effort/reachable-action'],
    plan: 'People who know the page may react to a change because it is new. Run for at least the full period you planned, and compare early and late results as a check only.'
  }
});

// What the team can change, from least to most. A template needs one of these levels:
// wording  edits text that is already there, in its place, such as a button label
// text     also adds a short text, but no link, heading or new position for something else
// layout   also adds, moves, restyles or restructures content, links, headings, tables or images
// code     also changes how the page or a form works
const SCOPES = freeze({
  wording: { label: 'Change existing text only', rank: 0 }, text: { label: 'Change or add short text', rank: 1 },
  layout: { label: 'Text, links and layout', rank: 2 }, code: { label: 'Text, layout and code', rank: 3 }
});
// Every template is listed. An unknown one is an error, never a small change.
const WORK = freeze({
  'clarity/cta-copy': 'wording', 'clarity/value-proposition': 'layout', 'clarity/visual-hierarchy': 'layout', 'clarity/product-options': 'layout',
  'clarity/comparison': 'layout', 'clarity/section-links': 'layout', 'clarity/page-summary': 'text', 'clarity/next-topic': 'layout',
  'clarity/tour-label': 'wording', 'clarity/form-purpose': 'text',
  'trust/reassurance': 'text', 'trust/next-steps': 'text', 'trust/verified-proof': 'layout', 'trust/returns-terms': 'text', 'trust/billing-terms': 'text',
  'trust/data-use': 'text', 'trust/authorship': 'text', 'trust/sources': 'layout', 'trust/disclosure': 'layout', 'trust/review-topics': 'code',
  'trust/product-photos': 'layout', 'trust/specification-source': 'text', 'trust/security-overview': 'layout', 'trust/customer-example': 'layout',
  'effort/remove-step': 'code', 'effort/key-information': 'layout', 'effort/reachable-action': 'code', 'effort/preserve-options': 'code',
  'effort/fewer-fields': 'code', 'effort/form-guidance': 'code', 'effort/readable-sections': 'layout', 'effort/expandable-detail': 'code', 'effort/image-controls': 'code'
});
export function workFor(id) {
  if (!Object.hasOwn(WORK, id)) throw Error('UNKNOWN_TEMPLATE');
  return WORK[id];
}

// Wording that someone in the business is responsible for: policies, prices, privacy, security, authorship, advertising.
const OWNED = freeze(['trust/reassurance', 'trust/returns-terms', 'trust/billing-terms', 'trust/data-use', 'trust/authorship', 'trust/disclosure', 'trust/specification-source', 'trust/security-overview']);
const OWNER_CHECK = 'Ask the person responsible for this information to confirm the exact wording. Both versions must already show everything you are required to show. Never test leaving it out.';

// [what the page might say or do now, what the new version might say or do], for one invented offer.
const q = text => '“' + text + '”';
const cta = (o, goal) => q(goal === 'lead' ? o.cta.lead : o.cta.conversion);
const upper = text => text.charAt(0).toUpperCase() + text.slice(1);
const EXAMPLES = freeze({
  'clarity/cta-copy': (o, goal) => ['The button says ' + q(goal === 'lead' ? 'Submit' : 'Continue'), 'The button says ' + cta(o, goal)],
  'clarity/value-proposition': (o, goal) => [q(o.benefit) + ' appears below the ' + cta(o, goal) + ' button', q(o.benefit) + ' appears directly above the button'],
  'clarity/visual-hierarchy': (o, goal) => [cta(o, goal) + ' and a link to ' + o.detail + ' look the same', cta(o, goal) + ' is a filled button and the link is plain text'],
  'clarity/product-options': o => ['The missing choice is explained only after someone presses the button', q(o.options) + ' is shown beside the button from the start'],
  'clarity/comparison': o => ['The page describes one product', 'A short table compares it with two similar products by ' + o.compare],
  'clarity/section-links': o => ['The sections can be found only by scrolling', 'Links near the top name the sections: ' + o.sections],
  'clarity/page-summary': o => ['The page opens with a general welcome', 'The page opens with ' + q(o.summary)],
  'clarity/next-topic': o => ['The page ends with ' + q('Related articles'), 'The page ends with one link: ' + q(o.next)],
  'clarity/tour-label': o => ['The link says ' + q('Watch video'), 'The link says ' + q(o.tour)],
  'clarity/form-purpose': o => ['The form starts with an empty field and no explanation', 'A line above the form says ' + q(o.after.lead)],
  'trust/reassurance': (o, goal) => ['Nothing is said near ' + cta(o, goal), 'A line under the button says ' + q(o.reassure[goal])],
  'trust/next-steps': (o, goal) => ['The ' + cta(o, goal) + ' button stands alone', 'A line under the button says ' + q(o.after[goal])],
  'trust/verified-proof': (o, goal) => [upper(o.proof) + ' is at the bottom of the page', 'The same item is beside ' + cta(o, goal)],
  'trust/returns-terms': o => ['The same terms are shown on the next step, before payment', 'One line beside the purchase button states ' + o.terms],
  'trust/billing-terms': (o, goal) => ['The same terms are shown on the next step, before anyone commits', 'One line beside ' + cta(o, goal) + ' states ' + o.billing],
  'trust/data-use': o => ['The form shows only a link to the privacy policy', 'A line beside the form says ' + q('We use your details to send the ' + o.use + ', not for marketing.')],
  'trust/authorship': o => ['No author or date is shown under the headline', 'A line under the headline says ' + q(o.author)],
  'trust/sources': o => ['An important statement has no source', 'The same statement links to ' + o.source],
  'trust/disclosure': o => ['The required note is a line above the text', 'The same note is a label beside the headline: ' + q(o.commercial)],
  'trust/review-topics': o => ['All reviews are in one long list', 'Buttons above the list filter reviews by topic: ' + o.topics],
  'trust/product-photos': o => ['The gallery shows the product alone on a white background', 'The gallery also shows ' + o.photo],
  'trust/specification-source': o => [q(o.spec) + ' is listed without a date', q(o.spec) + ' is followed by the date it was last checked and the team that checked it'],
  'trust/security-overview': o => ['Security details are only in a long document', 'A short section states ' + o.security + ', and links to the document'],
  'trust/customer-example': o => ['Customer examples are on a separate page', 'The section about ' + o.feature + ' shows ' + o.customer],
  'effort/remove-step': (o, goal) => ['After ' + cta(o, goal) + ' comes ' + (goal === 'lead' ? 'an account sign-up before the request is sent' : o.step), 'That step is left out'],
  'effort/key-information': (o, goal) => [upper(o.info) + ' can be found only below ' + cta(o, goal), 'The same information is directly above the button'],
  'effort/reachable-action': (o, goal) => [cta(o, goal) + ' scrolls out of view', cta(o, goal) + ' stays at the bottom of a small screen'],
  'effort/preserve-options': o => ['Going back clears the choice of ' + o.chosen, 'Going back keeps ' + o.chosen],
  'effort/fewer-fields': o => ['The form asks for a name, an email address and ' + o.field, 'The form no longer asks for ' + o.field],
  'effort/form-guidance': () => ['After sending, the form says ' + q('Invalid input'), 'On leaving the email field, a message beside it says ' + q('This email address looks incomplete')],
  'effort/readable-sections': o => ['The text is one long passage', 'The text is split under the headings ' + o.sections],
  'effort/expandable-detail': o => ['The page always shows ' + o.detail, 'The page has a closed section named after its content, with ' + o.detail + ' inside'],
  'effort/image-controls': () => ['Small arrows on the photo work only with a mouse', 'Large previous and next buttons also work with touch and keyboard']
});

const QUESTIONS = freeze({
  offer: 'What the page offers', symptom: 'Where the problem shows', device: 'Device most people use', arrival: 'How most people arrive', scope: 'What your team can change'
});
export const DETAILS = Object.freeze(Object.keys(QUESTIONS));
export const describeDetail = key => QUESTIONS[key];

// Only choices that could matter for this brief. eligibleIds are the templates its page, goal and friction allow.
export function detailChoices({ context, friction }, eligibleIds) {
  const pick = (all, keep) => Object.entries(all).filter(([, x]) => keep(x)).map(([value, x]) => ({ value, label: x.label }));
  return {
    offer: pick(OFFERS, x => x.context === context),
    symptom: pick(SYMPTOMS, x => x.friction === friction && x.fits.some(id => eligibleIds.includes(id))),
    device: pick(DEVICES, () => true), arrival: pick(ARRIVALS, () => true), scope: pick(SCOPES, () => true)
  };
}

const tables = { symptom: SYMPTOMS, device: DEVICES, arrival: ARRIVALS };
export const matches = (details, id) => Object.keys(tables).filter(key => tables[key][details[key]]?.fits.includes(id));
export const withinScope = (details, id) => details.scope === 'unknown' || SCOPES[workFor(id)].rank <= SCOPES[details.scope].rank;
// Where the problem shows says most about which change to try, so it outweighs device and arrival together.
export const fitScore = (details, id) => matches(details, id).reduce((sum, key) => sum + (key === 'symptom' ? 4 : 1), 0);

const labelOf = (key, value) => ({ offer: OFFERS, scope: SCOPES, ...tables })[key][value].label;

// Added to an idea by trusted code. The example is invented and says so.
export function tailor({ goal, details }, id) {
  const offer = OFFERS[details.offer], pair = offer && EXAMPLES[id](offer, goal);
  return {
    matchedAnswers: matches(details, id).map(key => labelOf(key, details[key])),
    // Only the answer about where the problem shows says what an idea is for.
    role: details.symptom === 'unknown' ? null : SYMPTOMS[details.symptom].fits.includes(id) ? 'fits-problem' : 'alternative-starting-point',
    work: workFor(id),
    example: pair ? { status: 'invented', about: offer.thing, control: pair[0], variant: pair[1], ownerCheck: OWNED.includes(id) ? OWNER_CHECK : null } : null
  };
}

// Whether any idea acts on the place where the author says the problem shows. Text from elsewhere is not judged.
export function problemFit({ details }, ideas) {
  if (details.symptom === 'unknown') return null;
  const own = ideas.every(i => i.tailoring);
  return { answer: SYMPTOMS[details.symptom].label, status: !own ? 'not-assessed' : ideas.some(i => i.tailoring.role === 'fits-problem') ? 'matched' : 'no-match' };
}

// Template ideas are kept within what the team can change. For text from elsewhere nobody has checked that.
export function scopeCheck({ details }, templateId) {
  const stated = details.scope !== 'unknown';
  return { limit: stated ? SCOPES[details.scope].label : null, status: !stated ? 'not-stated' : templateId ? 'within-limit' : 'unverified-needs-human-review' };
}

// Written for each goal. Nothing is borrowed from another goal: null means that nothing is suggested.
export const alsoWatchFor = (offer, goal) => OFFERS[offer]?.watch[goal] ?? null;

export function contextNotes({ goal, details, evidence }) {
  const symptom = SYMPTOMS[details.symptom], known = DETAILS.filter(key => details[key] !== 'unknown');
  // Analytics can size a problem and interviews can explain it, so suggest whichever the author lacks.
  const checks = !symptom ? [] : [...(evidence === 'qualitative' ? [] : [symptom.ask]), ...(evidence === 'analytics' ? [] : [symptom.measure])];
  return {
    status: 'self-reported-not-inspected',
    stated: known.map(key => ({ question: QUESTIONS[key], answer: labelOf(key, details[key]) })),
    unanswered: DETAILS.filter(key => !known.includes(key)).map(key => QUESTIONS[key]),
    confirmProblem: checks,
    planNotes: [DEVICES[details.device]?.plan, ARRIVALS[details.arrival]?.plan].filter(Boolean),
    alsoWatch: alsoWatchFor(details.offer, goal)
  };
}
