// The scoring sets, newest last. A test fails when an idea, a sign, the rubric, the guide, the measurement
// plan, the split, a control or the scoring policy changes without a new entry here. Keep old entries.
// Set 1 was withdrawn before anyone saw it: its digest did not cover the split, the controls' flaws or
// the scoring policy. Its ideas are the same as those of set 2.
export const FROZEN = Object.freeze([
  Object.freeze({
    number: 1, date: '2026-12-24',
    core: 'c52632af31beae889750559256c4215375f06aa43d267a4586b177bf4e7c444d',
    full: '338a7d76bd46649bc2fd81a9116fa8dd821c13f9d9ad0791f443561ba82bd495'
  }),
  Object.freeze({
    number: 2, date: '2026-12-24',
    core: '75c2a6ff710f1d7c7e33c7ac02b7c644150dfbbca2637110350990b6add501f5',
    full: '479191c7f944e7e22d662a96e8a04200ea66c4611084b0c926883f78149ff746'
  })
]);

export const frozenNumber = corpus => FROZEN.find(f => f[corpus.set] === corpus.digest)?.number ?? null;
