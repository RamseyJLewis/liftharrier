// The release check. It answers two separate questions: did the review finish properly, and did the
// reviewers accept every template? It never approves a release, which needs people.
import { POLICY } from './policy.mjs';
import { decide, summarize } from './summary.mjs';

// first: the scores that each reviewer gave alone. final: the scores after they discussed the rows
// that were 2 points apart. Agreement and controls always come from the first scores.
export function releaseCheck(corpus, first, final = first) {
  const before = summarize(corpus, first), after = summarize(corpus, final), reviewers = before.reviewers;
  if (after.reviewers.length !== reviewers.length || reviewers.some(r => !final.has(r))) throw Error('REVIEWERS_DIFFER');
  const open = [], rowDecision = (reviews, row) => decide(reviewers.map(r => reviews.get(r).get(row.rowId).scores));

  if (before.frozenSet === null) open.push('SET_NOT_FROZEN');
  if (reviewers.length < POLICY.minimumReviewers) open.push('TOO_FEW_REVIEWERS');
  for (const c of before.controlCheck) if (c.result !== 'ok') open.push('CONTROLS_MISSED ' + c.reviewer);
  for (const [key, { agreement }] of Object.entries(before.dimensions)) if (agreement.some(a => a.result !== 'enough')) open.push('LOW_AGREEMENT ' + key);
  for (const row of corpus.entries) {
    const discussed = rowDecision(first, row) === 'discuss';
    for (const r of reviewers) {
      const a = first.get(r).get(row.rowId), b = final.get(r).get(row.rowId);
      if (Object.keys(a.scores).every(k => a.scores[k] === b.scores[k])) continue;
      if (row.kind === 'control' || !discussed) open.push('CHANGED_WITHOUT_DISCUSSION ' + r + ' ' + row.rowId);
      else if (b.notes === '' || b.notes === a.notes) open.push('CHANGE_NOT_EXPLAINED ' + r + ' ' + row.rowId);
    }
    if (row.kind === 'template' && rowDecision(final, row) === 'discuss') open.push('NOT_RESOLVED ' + row.rowId);
  }

  const notAccepted = after.templates.filter(t => t.decision !== 'accept').map(({ templateId, decision }) => ({ templateId, decision }));
  const reviewComplete = open.length === 0;
  return {
    schema: 'harrier-lift-release-check/1', policy: POLICY.version, set: corpus.set, corpusDigest: corpus.digest, frozenSet: before.frozenSet, reviewers,
    reviewComplete, open,
    accepted: after.templates.filter(t => t.decision === 'accept').map(t => t.templateId), notAccepted,
    qualityMet: reviewComplete && notAccepted.length === 0,
    interpretation: 'reviewComplete says that the review followed its rules, whatever the opinions were. qualityMet also needs every template accepted. Neither is evidence of lift or approval of a release. A person must still confirm that reserve results were not used to tune wording.'
  };
}
