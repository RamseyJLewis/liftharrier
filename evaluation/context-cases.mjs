// Example briefs with context answers, for a person to judge the matching rules, invented examples and
// extra checks. Separate from the frozen scoring sets, and never added to them. No score is computed.
import { TEMPLATES } from '../demo/templates.mjs';
import { detailsFor, describeFriction, describeWork, localDraft, noMatchText, approveBrief, previewBrief } from '../demo/core.mjs';
import { alsoWatchFor, workFor } from '../demo/context.mjs';

const c = (id, context, goal, friction, details, elements = {}) => Object.freeze({ id, context, goal, friction, details: Object.freeze(details), elements: Object.freeze(elements) });
// Each kind of offer and each place where a problem shows appears at least once.
export const CONTEXT_CASES = Object.freeze([
  c('C1', 'ecommerce', 'conversion', 'trust', { offer: 'electronics', symptom: 'worried-terms', arrival: 'search', scope: 'text' }),
  c('C2', 'ecommerce', 'engagement', 'trust', { offer: 'clothing', symptom: 'unsure-fit', device: 'phone' }),
  c('C3', 'ecommerce', 'conversion', 'effort', { offer: 'consumable', symptom: 'errors', device: 'phone', scope: 'code' }),
  c('C4', 'ecommerce', 'engagement', 'clarity', { offer: 'electronics', symptom: 'wrong-choice', device: 'computer' }),
  c('C5', 'saas', 'lead', 'clarity', { offer: 'sales-led', symptom: 'no-action', device: 'phone', arrival: 'ad', scope: 'layout' }),
  c('C6', 'saas', 'conversion', 'trust', { offer: 'self-serve', symptom: 'worried-terms', arrival: 'returning' }),
  c('C7', 'saas', 'lead', 'trust', { offer: 'developer', symptom: 'worried-data', scope: 'text' }),
  c('C8', 'saas', 'engagement', 'effort', { offer: 'self-serve', symptom: 'hunting', scope: 'layout' }),
  c('C9', 'saas', 'lead', 'effort', { offer: 'sales-led', symptom: 'not-finished', device: 'both' }),
  c('C10', 'content', 'engagement', 'clarity', { offer: 'guide', symptom: 'not-understood', arrival: 'search' }),
  c('C11', 'content', 'engagement', 'trust', { offer: 'comparison', symptom: 'doubts-claims' }),
  c('C12', 'content', 'conversion', 'clarity', { offer: 'news', symptom: 'no-action', scope: 'wording' }),
  // The only template for this problem needs a form and privacy terms, and the author says there are none.
  c('C13', 'content', 'lead', 'trust', { offer: 'guide', symptom: 'worried-data' }, { form: 'absent', terms: 'absent' })
]);

export function caseDraft({ context, goal, friction, details, elements }) {
  const plain = { context, goal, friction, evidence: 'none' }, known = localDraft(approveBrief(previewBrief(plain), true)).brief;
  return localDraft(approveBrief(previewBrief({ ...known, elements: { ...known.elements, ...elements }, details: { ...known.details, ...details } }), true));
}

const QUESTIONS = Object.freeze([
  'Would you try these ideas, in this order, for the problem described?',
  'Does each example show only the one change that its idea describes?',
  'Does each idea stay within what the team can change?',
  'Do the checks and the extra thing to watch make sense for this goal?'
]);

export function contextReview() {
  const cases = CONTEXT_CASES.flatMap(item => {
    const { brief, context, ideas } = caseDraft(item);
    return [
      '## Case ' + item.id, '',
      'Page: ' + brief.context + '. Goal: ' + brief.goal + '. Friction: ' + describeFriction(brief.friction) + '.', '',
      ...context.stated.map(x => '- ' + x.question + ': ' + x.answer),
      ...Object.entries(item.elements).map(([k, v]) => '- Page element "' + k + '": ' + v), '',
      ...(context.problemFit?.status === 'no-match' ? [noMatchText(context.problemFit), ''] : []),
      ...ideas.flatMap(i => [
        i.id + '. **' + i.title + '** (' + i.attribution.templateId + ', ' + describeWork(i.tailoring.work).toLowerCase() + (i.tailoring.role === 'alternative-starting-point' ? ', alternative starting point' : '') + ')',
        '   - Change: ' + i.variant,
        '   - Now: ' + i.tailoring.example.control,
        '   - New version: ' + i.tailoring.example.variant,
        ...(i.tailoring.example.ownerCheck ? ['   - Before use: ' + i.tailoring.example.ownerCheck] : [])
      ]), '',
      ...context.confirmProblem.map(x => '- Check the problem: ' + x), ...context.planNotes.map(x => '- Plan: ' + x),
      '- Also watch: ' + (context.alsoWatch ?? 'nothing suggested'), '',
      ...QUESTIONS.map(x => '- [ ] ' + x), '- Notes:', ''
    ];
  });
  const offers = ['ecommerce', 'saas', 'content'].flatMap(context => detailsFor({ context, goal: 'conversion', friction: 'clarity', evidence: 'none' }).offer);
  return [
    '# LiftHarrier: review of the optional context answers', '',
    'Status: UNREVIEWED. Every example is invented. This packet is separate from the frozen scoring sets, and nothing here counts as a score for them.', '',
    ...cases,
    '## What each template changes', '', '| Template | Change | Kind of work |', '|---|---|---|',
    ...Object.values(TEMPLATES).flat().map(t => '| ' + t.id + ' | ' + t.variant + ' | ' + describeWork(workFor(t.id)) + ' |'), '',
    '## What to watch for each offer and goal', '', '| Offer | Conversion | Engagement | Lead |', '|---|---|---|---|',
    ...offers.map(o => '| ' + [o.label, ...['conversion', 'engagement', 'lead'].map(goal => alsoWatchFor(o.value, goal) ?? 'nothing suggested')].join(' | ') + ' |'), ''
  ].join('\n');
}
