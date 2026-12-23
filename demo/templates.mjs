// Deterministic hypothesis templates. Authored general CRO ideas, not observations of any page.
// contexts/goals say where a template is allowed; requires says what a person must confirm exists.
const ALL = Object.freeze(['ecommerce', 'saas', 'content']);
const t = (id, contexts, goals, effort, title, variant, rationale, requires, guardrail) => Object.freeze({
  id, contexts: Object.freeze(contexts), goals: Object.freeze(goals), effort, title, variant, rationale, requires, guardrail
});

export const TEMPLATES = Object.freeze({
  clarity: Object.freeze([
    t('clarity/cta-copy', ALL, ['conversion', 'lead'], 'low', 'Clarify the primary CTA', 'Replace generic CTA copy with a specific next step', 'clearer expectations may reduce uncertainty', 'A primary call to action whose current label is generic or ambiguous', 'Abandonment immediately after the primary action'),
    t('clarity/value-proposition', ALL, ['conversion', 'lead'], 'medium', 'Clarify the value proposition', 'Move a concise primary benefit above the CTA', 'better comprehension may strengthen intent', 'An accurate primary benefit that is currently below or away from the call to action', 'Visibility of required legal or product information that moves down the page'),
    t('clarity/visual-hierarchy', ALL, ['conversion', 'lead'], 'medium', 'Reduce competing actions', 'Make the primary action visually distinct from secondary links', 'clearer hierarchy may reduce decision friction', 'Several similarly styled actions competing near the primary action', 'Use of the secondary links that become less prominent'),
    t('clarity/product-options', ['ecommerce'], ['conversion', 'engagement'], 'medium', 'Label required product options', 'Label the required product choices beside the purchase action', 'visible requirements may reduce confusion at the purchase action', 'Required options such as size or color that are easy to miss', 'Option selection errors and wrong-item returns'),
    t('clarity/comparison', ['ecommerce'], ['engagement'], 'medium', 'Compare similar options', 'Add a concise comparison with similar products already in the catalog', 'direct comparison may make differences easier to understand', 'At least two genuinely comparable products with accurate attributes', 'Product page exits and time to load'),
    t('clarity/section-links', ALL, ['engagement'], 'medium', 'Add descriptive section links', 'Add descriptive links to the main sections near the top of the page', 'visible structure may help participants find relevant detail', 'A page long enough to have distinct sections with headings', 'Keyboard focus order and mobile layout stability'),
    t('clarity/page-summary', ['saas', 'content'], ['engagement'], 'low', 'Summarize the page early', 'Add a short summary of what the page covers near the top', 'early orientation may help participants judge relevance', 'A page whose purpose is not stated near the top', 'Completion of the main content by participants who read only the summary'),
    t('clarity/next-topic', ['content'], ['engagement'], 'low', 'Describe the next step', 'Replace generic related links with one descriptive next topic', 'a specific next topic may be easier to evaluate', 'Generic related links and a relevant follow-on page', 'Use of other navigation and returns to the previous page'),
    t('clarity/tour-label', ['saas'], ['engagement'], 'low', 'Label the product tour', 'Name what the product tour shows in its link label', 'a specific label may clarify what participants will see', 'An existing product tour or demonstration on the page', 'Tour abandonment shortly after it opens'),
    t('clarity/form-purpose', ALL, ['lead'], 'low', 'State what the form provides', 'State above the form what the participant receives after submitting it', 'a clear exchange may reduce uncertainty about submitting', 'A lead form whose outcome is not explained', 'Proportion of submitted leads that are valid and relevant')
  ]),
  trust: Object.freeze([
    t('trust/reassurance', ALL, ['conversion', 'lead'], 'low', 'Place reassurance near the CTA', 'Test a concise, accurate reassurance statement near the action', 'relevant reassurance may reduce uncertainty', 'A true and approved reassurance statement', 'Complaints or contacts caused by misunderstood terms'),
    t('trust/next-steps', ALL, ['conversion', 'lead'], 'low', 'Surface transparent next steps', 'Explain what happens immediately after the action', 'predictability may reduce hesitation', 'A known, stable process after the action', 'Drop-off at the step that follows the action'),
    t('trust/verified-proof', ALL, ['conversion', 'lead'], 'medium', 'Highlight verified proof', 'Test existing verified proof or policies near the action', 'credible evidence may strengthen confidence', 'Genuine, permitted reviews, certifications or policies', 'Page load performance and distraction from the primary action'),
    t('trust/returns-terms', ['ecommerce'], ['conversion'], 'low', 'Show delivery and returns terms', 'Show the existing delivery and returns terms beside the purchase action', 'visible terms may reduce perceived purchase risk', 'Current delivery and returns terms confirmed by the business', 'Return rate and delivery-related contacts'),
    t('trust/billing-terms', ['saas'], ['conversion'], 'low', 'Show trial and billing terms', 'State the existing trial, billing and cancellation terms beside the sign-up action', 'transparent terms may reduce hesitation about commitment', 'Current trial, billing and cancellation terms confirmed by the business', 'Early cancellations and billing-related contacts'),
    t('trust/data-use', ALL, ['lead'], 'low', 'Explain how details are used', 'Explain beside the form how submitted details are used, consistent with the published privacy policy', 'clear data use may reduce privacy concern', 'A lead form and an approved privacy statement', 'Consent choices and unsubscribe requests'),
    t('trust/authorship', ['content'], ['engagement'], 'low', 'Show authorship and review date', 'Show the existing author, relevant expertise and review date near the headline', 'visible authorship may help participants judge credibility', 'Accurate author and review information', 'Exits from participants who see an old review date'),
    t('trust/sources', ['content'], ['engagement'], 'medium', 'Link statements to sources', 'Link important statements to their existing sources', 'traceable sources may strengthen confidence in the content', 'Reliable sources already used for the content', 'Exits through source links before the qualifying event'),
    t('trust/disclosure', ['content'], ['engagement'], 'low', 'Label commercial content clearly', 'Label sponsored or affiliate content next to the headline', 'clear disclosure may support trust in the page', 'Sponsored or affiliate content whose disclosure is hard to notice', 'Complaints about unclear commercial content'),
    t('trust/review-topics', ['ecommerce'], ['engagement'], 'medium', 'Group reviews by topic', 'Let participants filter existing genuine reviews by topic', 'relevant reviews may answer specific concerns', 'Enough genuine reviews to group without hiding negative ones', 'Visibility of negative reviews and page load performance'),
    t('trust/product-photos', ['ecommerce'], ['engagement'], 'medium', 'Show realistic product photos', 'Add existing accurate product photographs that show scale and detail', 'realistic images may reduce uncertainty about the product', 'Accurate photographs with usage rights', 'Page load performance and not-as-described returns'),
    t('trust/specification-source', ['ecommerce', 'saas'], ['engagement'], 'low', 'Show when details were checked', 'Show when the listed specifications were last checked and by whom', 'visible maintenance may strengthen confidence in the details', 'Specifications with a known owner and check date', 'Exits from participants who see an old check date'),
    t('trust/security-overview', ['saas'], ['engagement'], 'medium', 'Summarize security documentation', 'Summarize the existing security documentation on the page and link to it', 'accessible security detail may answer evaluation questions', 'Approved security documentation that can be public', 'Accuracy of security statements after review'),
    t('trust/customer-example', ['saas'], ['engagement'], 'medium', 'Show a relevant customer example', 'Show an existing approved customer example near the feature it describes', 'a relevant example may make the feature easier to evaluate', 'A genuine customer example approved for publication', 'Page load performance and distraction from the primary action')
  ]),
  effort: Object.freeze([
    t('effort/remove-step', ALL, ['conversion', 'lead'], 'medium', 'Simplify the first step', 'Test removing a nonessential interaction', 'lower effort may reduce abandonment', 'An interaction that the business and legal owners agree is nonessential', 'Errors or missing information later in the process'),
    t('effort/key-information', ALL, ['conversion', 'engagement'], 'low', 'Expose key information earlier', 'Move essential decision information before the action', 'earlier access may reduce unnecessary navigation', 'Decision information that currently appears after the action', 'Distance from the page start to the primary action'),
    t('effort/reachable-action', ALL, ['conversion'], 'medium', 'Keep the action reachable', 'Keep the primary action reachable while scrolling on small screens', 'a reachable action may reduce backtracking', 'A long page where the primary action scrolls out of view', 'Accidental activations and content hidden behind the fixed action'),
    t('effort/preserve-options', ['ecommerce'], ['conversion'], 'medium', 'Preserve selected options', 'Preserve selected product options when a participant navigates back', 'retained choices may reduce repeated work', 'Product options that are currently lost on navigation', 'Wrong-option orders'),
    t('effort/fewer-fields', ALL, ['lead'], 'low', 'Ask for fewer details', 'Remove form fields that are not needed for the first response', 'fewer fields may reduce the effort of submitting', 'A lead form with fields that the receiving team agrees to drop', 'Proportion of submitted leads that are valid and relevant'),
    t('effort/form-guidance', ALL, ['lead'], 'medium', 'Improve form guidance', 'Add clear instructions and inline validation', 'clearer guidance may prevent avoidable errors', 'A lead form with avoidable validation errors', 'Form errors announced to assistive technology'),
    t('effort/readable-sections', ['saas', 'content'], ['engagement'], 'low', 'Break up long passages', 'Break long passages into short sections with descriptive headings', 'scannable structure may reduce reading effort', 'Long passages without descriptive headings', 'Completion of the main content'),
    t('effort/expandable-detail', ALL, ['engagement'], 'medium', 'Group secondary detail', 'Group secondary detail under clearly labeled expandable sections', 'less initial detail may make the main content easier to follow', 'Secondary detail that is not required information', 'Discovery of the detail that becomes collapsed'),
    t('effort/image-controls', ['ecommerce'], ['engagement'], 'medium', 'Improve product image controls', 'Make product image controls larger and operable by keyboard', 'easier controls may reduce the effort of inspecting the product', 'A product gallery with small or pointer-only controls', 'Page load performance and accidental activations')
  ])
});

const effortOrder = Object.freeze({ low: 0, medium: 1, high: 2 });
export const effortRank = effort => effortOrder[effort];

// Page-specific templates come before generic ones, then lower effort, then authored order.
// This picks relevant starting points. It is not a prediction of impact.
export function selectTemplates({ context, goal, friction }) {
  return TEMPLATES[friction]
    .filter(x => x.contexts.includes(context) && x.goals.includes(goal))
    .map((x, index) => ({ x, index }))
    .sort((a, b) => a.x.contexts.length - b.x.contexts.length || effortRank(a.x.effort) - effortRank(b.x.effort) || a.index - b.index)
    .slice(0, 3)
    .map(({ x }) => x);
}
