// The scoring set that people may review. A test fails when an idea, a sign, the rubric or the
// measurement plan changes without a new entry here. Keep old entries: finished sheets name them.
export const FROZEN = Object.freeze([
  Object.freeze({
    number: 1, date: '2026-12-24',
    core: 'c52632af31beae889750559256c4215375f06aa43d267a4586b177bf4e7c444d',
    full: '338a7d76bd46649bc2fd81a9116fa8dd821c13f9d9ad0791f443561ba82bd495'
  })
]);

export const frozenNumber = corpus => FROZEN.find(f => f[corpus.set] === corpus.digest)?.number ?? null;
