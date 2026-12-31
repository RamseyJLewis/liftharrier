// Deterministic hypothesis templates. Authored general CRO ideas, not observations of any page.
// needs lists page elements from ELEMENTS that the idea cannot work without.
// reasonSignal is something to compare between both arms that shows whether the rationale holds,
// and reasonDirection is where it should move. The change should plausibly move it through the reason, but
// must not guarantee the move: adding photos raises photo views even if nobody becomes more certain. No event
// that exists in only one arm. All of these are proposals: no event or survey exists yet.
// contexts/goals say where a template is allowed; requires says what a person must confirm exists.
import { fitScore, withinScope } from './context.mjs';

export const ELEMENTS = Object.freeze({
  cta: 'A primary call to action',
  form: 'A lead form',
  options: 'Required product options, such as size',
  proof: 'Genuine reviews, certifications or customer examples',
  terms: 'Current delivery, billing or privacy terms',
  images: 'Product photos or a gallery',
  sections: 'Long content with distinct sections',
  authorship: 'Author or source information',
  specifications: 'Published specifications or security documentation',
  related: 'Related links',
  tour: 'A product tour or demo',
  commercial: 'Sponsored or affiliate content'
});
export const ELEMENT_STATES = Object.freeze(['unknown', 'present', 'absent']);

const ALL = Object.freeze(['ecommerce', 'saas', 'content']);
const t = (id, needs, contexts, goals, effort, title, variant, rationale, reasonSignal, reasonDirection, requires, guardrail) => Object.freeze({
  id, needs: Object.freeze(needs), contexts: Object.freeze(contexts), goals: Object.freeze(goals), effort, title, variant, rationale, reasonSignal, reasonDirection, requires, guardrail
});

export const TEMPLATES = Object.freeze({
  clarity: Object.freeze([
    t('clarity/cta-copy', ['cta'], ALL, ['conversion', 'lead'], 'low', 'Clarify the primary CTA', 'Replace generic CTA copy with a specific next step', 'clearer expectations may reduce uncertainty', 'Participants who open help content within a fixed time after first seeing the page', 'fall', 'A primary call to action whose current label is generic or ambiguous', 'Abandonment immediately after the primary action'),
    t('clarity/value-proposition', ['cta'], ALL, ['conversion', 'lead'], 'medium', 'Clarify the value proposition', 'Move a concise primary benefit above the CTA', 'better comprehension may strengthen intent', 'Participants who correctly pick the main benefit in a short survey', 'rise', 'An accurate primary benefit that is currently below or away from the call to action', 'Visibility of required legal or product information that moves down the page'),
    t('clarity/visual-hierarchy', ['cta'], ALL, ['conversion', 'lead'], 'medium', 'Reduce competing actions', 'Make the primary action visually distinct from secondary links', 'clearer hierarchy may reduce decision friction', 'Participants who report that the main action was easy to find in a short survey', 'rise', 'Several similarly styled actions competing near the primary action', 'Use of the secondary links that become less prominent'),
    t('clarity/product-options', ['options'], ['ecommerce'], ['conversion', 'engagement'], 'medium', 'Label required product options', 'Label the required product choices beside the purchase action', 'visible requirements may reduce confusion at the purchase action', 'Participants whose first purchase attempt has a required option missing', 'fall', 'Required options such as size or color that are easy to miss', 'Wrong-item returns and exits near the purchase action'),
    t('clarity/comparison', [], ['ecommerce'], ['engagement'], 'medium', 'Compare similar options', 'Add a concise comparison with similar products already in the catalog', 'direct comparison may make differences easier to understand', 'Participants who correctly name a difference between similar products in a short survey', 'rise', 'At least two genuinely comparable products with accurate attributes', 'Product page exits and time to load'),
    t('clarity/section-links', ['sections'], ALL, ['engagement'], 'medium', 'Add descriptive section links', 'Add descriptive links to the main sections near the top of the page', 'visible structure may help participants find relevant detail', 'Participants who report finding the detail they looked for in a short survey', 'rise', 'A page long enough to have distinct sections with headings', 'Keyboard focus order and mobile layout stability'),
    t('clarity/page-summary', [], ['saas', 'content'], ['engagement'], 'low', 'Summarize the page early', 'Add a short summary of what the page covers near the top', 'early orientation may help participants judge relevance', 'Participants who correctly describe what the page covers in a short survey', 'rise', 'A page whose purpose is not stated near the top', 'Completion of the main content by participants who read only the summary'),
    t('clarity/next-topic', ['related'], ['content'], ['engagement'], 'low', 'Describe the next step', 'Replace generic related links with one descriptive next topic', 'a specific next topic may be easier to evaluate', 'Participants who correctly say what the suggested next page covers in a short survey', 'rise', 'Generic related links and a relevant follow-on page', 'Use of other navigation and returns to the previous page'),
    t('clarity/tour-label', ['tour'], ['saas'], ['engagement'], 'low', 'Label the product tour', 'Name what the product tour shows in its link label', 'a specific label may clarify what participants will see', 'Participants who correctly say what the product tour shows in a short survey', 'rise', 'An existing product tour or demonstration on the page', 'Tour abandonment shortly after it opens'),
    t('clarity/form-purpose', ['form'], ALL, ['lead'], 'low', 'State what the form provides', 'State above the form what the participant receives after submitting it', 'a clear exchange may reduce uncertainty about submitting', 'Participants who report being unsure what they receive after submitting in a short survey', 'fall', 'A lead form whose outcome is not explained', 'Proportion of submitted leads that are valid and relevant')
  ]),
  trust: Object.freeze([
    t('trust/reassurance', ['cta'], ALL, ['conversion', 'lead'], 'low', 'Place reassurance near the CTA', 'Test a concise, accurate reassurance statement near the action', 'relevant reassurance may reduce uncertainty', 'Participants who open policy or contact pages within a fixed time after first seeing the page', 'fall', 'A true and approved reassurance statement', 'Complaints or contacts caused by misunderstood terms'),
    t('trust/next-steps', ['cta'], ALL, ['conversion', 'lead'], 'low', 'Surface transparent next steps', 'Explain what happens immediately after the action', 'predictability may reduce hesitation', 'Participants who correctly describe what happens after the action in a short survey', 'rise', 'A known, stable process after the action', 'Drop-off at the step that follows the action'),
    t('trust/verified-proof', ['proof'], ALL, ['conversion', 'lead'], 'medium', 'Highlight verified proof', 'Test existing verified proof or policies near the action', 'credible evidence may strengthen confidence', 'Participants who rate the offer as credible in a short survey', 'rise', 'Genuine, permitted reviews, certifications or policies', 'Page load performance and distraction from the primary action'),
    t('trust/returns-terms', ['terms'], ['ecommerce'], ['conversion'], 'low', 'Show delivery and returns terms', 'Show the existing delivery and returns terms beside the purchase action', 'visible terms may reduce perceived purchase risk', 'Participants who report worry about delivery or returns in a short survey', 'fall', 'Current delivery and returns terms confirmed by the business', 'Return rate and delivery-related contacts'),
    t('trust/billing-terms', ['terms'], ['saas'], ['conversion'], 'low', 'Show trial and billing terms', 'State the existing trial, billing and cancellation terms beside the sign-up action', 'transparent terms may reduce hesitation about commitment', 'Participants who report worry about unexpected charges in a short survey', 'fall', 'Current trial, billing and cancellation terms confirmed by the business', 'Early cancellations and billing-related contacts'),
    t('trust/data-use', ['form', 'terms'], ALL, ['lead'], 'low', 'Explain how details are used', 'Explain beside the form how submitted details are used, consistent with the published privacy policy', 'clear data use may reduce privacy concern', 'Participants who report concern about how their details are used in a short survey', 'fall', 'A lead form and an approved privacy statement', 'Consent choices and unsubscribe requests'),
    t('trust/authorship', ['authorship'], ['content'], ['engagement'], 'low', 'Show authorship and review date', 'Show the existing author, relevant expertise and review date near the headline', 'visible authorship may help participants judge credibility', 'Participants who rate the author as qualified on the topic in a short survey', 'rise', 'Accurate author and review information', 'Exits from participants who see an old review date'),
    t('trust/sources', ['authorship'], ['content'], ['engagement'], 'medium', 'Link statements to sources', 'Link important statements to their existing sources', 'traceable sources may strengthen confidence in the content', 'Participants who rate the statements on the page as reliable in a short survey', 'rise', 'Reliable sources already used for the content', 'Exits through source links before the qualifying event'),
    t('trust/disclosure', ['commercial'], ['content'], ['engagement'], 'low', 'Label commercial content clearly', 'Label sponsored or affiliate content next to the headline', 'clear disclosure may support trust in the page', 'Participants who describe the page as open about sponsorship in a short survey', 'rise', 'Sponsored or affiliate content whose disclosure is hard to notice', 'Complaints about unclear commercial content'),
    t('trust/review-topics', ['proof'], ['ecommerce'], ['engagement'], 'medium', 'Group reviews by topic', 'Let participants filter existing genuine reviews by topic', 'relevant reviews may answer specific concerns', 'Participants who report that their main concern was answered in a short survey', 'rise', 'Enough genuine reviews to group without hiding negative ones', 'Visibility of negative reviews and page load performance'),
    t('trust/product-photos', ['images'], ['ecommerce'], ['engagement'], 'medium', 'Show realistic product photos', 'Add existing accurate product photographs that show scale and detail', 'realistic images may reduce uncertainty about the product', 'Participants who report being unsure about the size or detail of the product in a short survey', 'fall', 'Accurate photographs with usage rights', 'Page load performance and not-as-described returns'),
    t('trust/specification-source', ['specifications'], ['ecommerce', 'saas'], ['engagement'], 'low', 'Show when details were checked', 'Show when the listed specifications were last checked and by whom', 'visible maintenance may strengthen confidence in the details', 'Participants who contact support to check a specification within a fixed time after first seeing the page', 'fall', 'Specifications with a known owner and check date', 'Exits from participants who see an old check date'),
    t('trust/security-overview', ['specifications'], ['saas'], ['engagement'], 'medium', 'Summarize security documentation', 'Summarize the existing security documentation on the page and link to it', 'accessible security detail may answer evaluation questions', 'Participants who ask sales or support a security question within a fixed time after first seeing the page', 'fall', 'Approved security documentation that can be public', 'Accuracy of security statements after review'),
    t('trust/customer-example', ['proof'], ['saas'], ['engagement'], 'medium', 'Show a relevant customer example', 'Show an existing approved customer example near the feature it describes', 'a relevant example may make the feature easier to evaluate', 'Participants who report understanding how the feature applies to them in a short survey', 'rise', 'A genuine customer example approved for publication', 'Page load performance and distraction from the primary action')
  ]),
  effort: Object.freeze([
    t('effort/remove-step', [], ALL, ['conversion', 'lead'], 'medium', 'Simplify the first step', 'Test removing a nonessential interaction', 'lower effort may reduce abandonment', 'Participants who begin the process but do not reach the next step that both versions share within a fixed time', 'fall', 'An interaction that the business and legal owners agree is nonessential', 'Errors or missing information later in the process'),
    t('effort/key-information', [], ALL, ['conversion', 'engagement'], 'low', 'Expose key information earlier', 'Move essential decision information before the action', 'earlier access may reduce unnecessary navigation', 'Participants who report that needed information was hard to find in a short survey', 'fall', 'Decision information that currently appears after the action', 'Distance from the page start to the primary action'),
    t('effort/reachable-action', ['cta'], ALL, ['conversion'], 'medium', 'Keep the action reachable', 'Keep the primary action reachable while scrolling on small screens', 'a reachable action may reduce backtracking', 'Participants who report that the next step was hard to reach in a short survey', 'fall', 'A long page where the primary action scrolls out of view', 'Accidental activations and content hidden behind the fixed action'),
    t('effort/preserve-options', ['options'], ['ecommerce'], ['conversion'], 'medium', 'Preserve selected options', 'Preserve selected product options when a participant navigates back', 'retained choices may reduce repeated work', 'Participants who report that choosing options took too much effort in a short survey', 'fall', 'Product options that are currently lost on navigation', 'Wrong-option orders'),
    t('effort/fewer-fields', ['form'], ALL, ['lead'], 'low', 'Ask for fewer details', 'Remove form fields that are not needed for the first response', 'fewer fields may reduce the effort of submitting', 'Time from first seeing the form to submitting it, with a fixed maximum counted for everyone who does not submit', 'fall', 'A lead form with fields that the receiving team agrees to drop', 'Proportion of submitted leads that are valid and relevant'),
    t('effort/form-guidance', ['form'], ALL, ['lead'], 'medium', 'Improve form guidance', 'Add clear instructions and inline validation', 'clearer guidance may prevent avoidable errors', 'Participants who enter an invalid value in a shared field, judged by the same rule at the same moment in both versions', 'fall', 'A lead form with avoidable validation errors', 'Form errors announced to assistive technology'),
    t('effort/readable-sections', ['sections'], ['saas', 'content'], ['engagement'], 'low', 'Break up long passages', 'Break long passages into short sections with descriptive headings', 'scannable structure may reduce reading effort', 'Participants who rate the page as easy to read in a short survey', 'rise', 'Long passages without descriptive headings', 'Completion of the main content'),
    t('effort/expandable-detail', [], ALL, ['engagement'], 'medium', 'Group secondary detail', 'Group secondary detail under clearly labeled expandable sections', 'less initial detail may make the main content easier to follow', 'Participants who correctly state the main point of the page in a short survey', 'rise', 'Secondary detail that is not required information', 'Discovery of the detail that becomes collapsed'),
    t('effort/image-controls', ['images'], ['ecommerce'], ['engagement'], 'medium', 'Improve product image controls', 'Make product image controls larger and operable by keyboard', 'easier controls may reduce the effort of inspecting the product', 'Participants whose first attempt to use an image control fails, judged by the same rule in both versions', 'fall', 'A product gallery with small or pointer-only controls', 'Page load performance and accidental activations')
  ])
});

const effortOrder = Object.freeze({ low: 0, medium: 1, high: 2 });
export const effortRank = effort => effortOrder[effort];

const eligible = ({ context, goal, friction }) => TEMPLATES[friction].filter(x => x.contexts.includes(context) && x.goals.includes(goal));

// The only elements worth asking about: those that could change the ideas for this brief.
export const relevantElements = brief => Object.keys(ELEMENTS).filter(key => eligible(brief).some(x => x.needs.includes(key)));

export const eligibleIds = brief => eligible(brief).map(x => x.id);

const possible = brief => x => !x.needs.some(key => brief.elements[key] === 'absent') && withinScope(brief.details, x.id);
export const ruledOut = brief => eligible(brief).filter(x => !possible(brief)(x)).length;

// Drop templates that need an element the author says is absent, or more than the team can change.
// Then put templates that fit the stated context and whose elements are all confirmed first,
// page-specific before generic, lower effort first, then authored order.
// This picks relevant starting points. It is not a prediction of impact.
export function selectTemplates(brief) {
  const confirmed = x => x.needs.length > 0 && x.needs.every(key => brief.elements[key] === 'present');
  const fit = x => fitScore(brief.details, x.id) + 2 * confirmed(x);
  return eligible(brief)
    .filter(possible(brief))
    .map((x, index) => ({ x, index }))
    .sort((a, b) => fit(b.x) - fit(a.x) || a.x.contexts.length - b.x.contexts.length || effortRank(a.x.effort) - effortRank(b.x.effort) || a.index - b.index)
    .slice(0, 3)
    .map(({ x }) => x);
}
