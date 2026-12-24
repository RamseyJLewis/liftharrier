// Summarizes completed human scores. It reports counts and disagreement, never one quality score.
import { RUBRIC, RUBRIC_VERSION } from '../demo/rubric.mjs';
import { frozenNumber } from './frozen.mjs';
import { REVIEWER } from './order.mjs';

const keys = RUBRIC.map(x => x.key);
const round = x => Math.round(x * 1000) / 1000;

// Linear-weighted Cohen's kappa for scores 0, 1, 2. Null if both reviewers used one same score
// throughout, because chance agreement is then complete and kappa is undefined.
export function weightedKappa(pairs) {
  const n = pairs.length;
  if (n === 0) return null;
  const a = [0, 0, 0], b = [0, 0, 0];
  let observed = 0, expected = 0;
  for (const [x, y] of pairs) { a[x]++; b[y]++; observed += Math.abs(x - y) / 2; }
  for (const x of [0, 1, 2]) for (const y of [0, 1, 2]) expected += a[x] * b[y] / n * Math.abs(x - y) / 2;
  return expected === 0 ? null : round(1 - observed / expected);
}

// Fixed before scoring. Kappa can be low or null when almost every score is the same, so very high
// exact agreement is enough by itself. These limits are a convention, not a law of statistics.
export const AGREEMENT = Object.freeze({ kappa: 0.6, exact: 0.9 });
export const agreementResult = (exact, kappa) => exact >= AGREEMENT.exact || (kappa !== null && kappa >= AGREEMENT.kappa) ? 'enough' : 'low';

// Fixed before scoring: any 0 rejects, two reviewers 2 points apart must talk first, all 2s accept.
export function decide(scoreSets) {
  const spread = keys.some(k => Math.max(...scoreSets.map(s => s[k])) - Math.min(...scoreSets.map(s => s[k])) === 2);
  if (spread) return 'discuss';
  const all = scoreSets.flatMap(s => keys.map(k => s[k]));
  return all.includes(0) ? 'reject' : all.includes(1) ? 'revise' : 'accept';
}

const severity = ['accept', 'revise', 'discuss', 'reject'];

// reviews: Map of reviewer ID to the Map returned by readWorksheet.
export function summarize(corpus, reviews) {
  const reviewers = [...reviews.keys()];
  if (reviewers.length === 0 || reviewers.some(r => !REVIEWER.test(r))) throw Error('INVALID_REVIEWERS');
  const rows = corpus.entries.filter(e => e.kind === 'template'), controls = corpus.entries.filter(e => e.kind === 'control');
  const at = (reviewer, row) => reviews.get(reviewer).get(row.rowId).scores;

  const dimensions = Object.fromEntries(keys.map(key => {
    const counts = [0, 0, 0];
    for (const r of reviewers) for (const row of rows) counts[at(r, row)[key]]++;
    const pairs = reviewers.flatMap((r, i) => reviewers.slice(i + 1).map(s => ({ reviewers: [r, s], scores: rows.map(row => [at(r, row)[key], at(s, row)[key]]) })));
    return [key, {
      counts: { fails: counts[0], needsRevision: counts[1], acceptable: counts[2] },
      agreement: pairs.map(p => {
        const exact = p.scores.filter(([x, y]) => x === y).length / rows.length, kappa = weightedKappa(p.scores);
        return { reviewers: p.reviewers, exact: round(exact), weightedKappa: kappa, result: agreementResult(exact, kappa) };
      })
    }];
  }));

  const templates = [...new Set(rows.map(r => r.group))].sort().map(templateId => {
    const own = rows.filter(r => r.group === templateId);
    const decisions = own.map(row => decide(reviewers.map(r => at(r, row))));
    // One unsuitable use is enough to need work, so a template takes its worst row.
    return { templateId, split: own[0].split, rows: own.length, decision: severity[Math.max(...decisions.map(d => severity.indexOf(d)))] };
  });
  const tally = split => {
    const own = templates.filter(t => t.split === split);
    return { templates: own.length, ...Object.fromEntries(severity.map(d => [d, own.filter(t => t.decision === d).length])) };
  };

  return {
    schema: 'harrier-lift-evaluation-summary/2', rubric: RUBRIC_VERSION, set: corpus.set, corpusDigest: corpus.digest, frozenSet: frozenNumber(corpus), reviewers,
    interpretation: 'Human opinions about synthetic hypotheses. Not evidence of lift, model quality or release approval. Count templates, not rows, because rows that share a template are not independent.',
    controlCheck: reviewers.map(reviewer => {
      const missed = controls.filter(c => at(reviewer, c)[c.flaw] === 2).map(c => c.flaw);
      return { reviewer, controls: controls.length, missed, result: missed.length > 1 ? 'recalibrate' : 'ok' };
    }),
    agreementAvailable: reviewers.length > 1,
    dimensions, templates, totals: { calibration: tally('calibration'), reserve: tally('reserve') }
  };
}
