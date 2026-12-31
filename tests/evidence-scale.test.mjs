import test from 'node:test';
import assert from 'node:assert/strict';
import { EVIDENCE_LEVELS } from '../demo/core.mjs';
import { describeScale, evidenceMarks, scaleLayout } from '../demo/evidence-scale.mjs';

test('the drawing has one mark for every kind of evidence in the brief, in the same order', () => {
  assert.deepEqual(evidenceMarks.map(([value]) => value), EVIDENCE_LEVELS);
  assert.throws(() => scaleLayout('proven'), /UNKNOWN_EVIDENCE/);
});
test('the needle stands on the chosen mark, inside the drawing, in both sizes', () => {
  for (const level of EVIDENCE_LEVELS) for (const narrow of [false, true]) {
    const { width, needle, marks } = scaleLayout(level, narrow), chosen = marks.filter(mark => mark.chosen);
    assert.deepEqual(chosen.map(mark => [mark.x, mark.label]), [[needle, evidenceMarks.find(([value]) => value === level)[1]]]);
    assert.ok(needle - 8 >= 0 && needle + 8 <= width); assert.ok(marks.every((mark, i) => !i || mark.x > marks[i - 1].x));
  }
});
test('the description says that the evidence is the person’s own statement', () => {
  assert.equal(describeScale('prior-test'), 'Evidence you say you have: past test. LiftHarrier has not seen it.');
});
