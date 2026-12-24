// How scores become decisions. Fixed before any scoring, and part of the frozen set: changing a
// value here changes every row ID, so sheets scored under other rules are rejected.
const freeze = value => { Object.values(value).forEach(v => typeof v === 'object' && freeze(v)); return Object.freeze(value); };

export const POLICY = freeze({
  version: 'harrier-lift-scoring/1',
  // One template in every three, by its place in its list, is for tuning. The rest are kept back.
  calibrationEvery: 3,
  minimumReviewers: 2,
  // A reviewer misses a control by giving full marks to its flaw.
  controls: { missedAt: 2, mostMissed: 1 },
  // Kappa can be low or null when almost every score is the same, so very high exact agreement is
  // enough by itself. These limits are a convention, not a law of statistics.
  agreement: { kappa: 0.6, exact: 0.9 },
  // Checked in this order. Anything else is accepted, which means that every score is 2.
  decisions: { discussSpread: 2, rejectScore: 0, reviseScore: 1 },
  templateDecision: 'worst-row',
  releaseRequires: 'every-template-accepted'
});
