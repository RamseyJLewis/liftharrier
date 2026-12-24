import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { approveBrief, countRuledOut, describeElement, localDraft, previewBrief } from '../demo/core.mjs';
import { TEMPLATES } from '../demo/templates.mjs';
import { FROZEN } from '../evaluation/frozen.mjs';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const guide = await read('docs/PRIVATE-BETA.md'), page = await read('demo/index.html');
const draft = brief => localDraft(approveBrief(previewBrief(brief), true));

test('the tester script names real choices and gives the results that testers will see', () => {
  for (const label of ['SaaS landing page', 'Lead completion rate', 'Unclear primary call to action', 'No evidence yet', 'Preview synthetic input', 'Generate draft hypotheses', 'Analytics evidence', 'Content page', 'High interaction effort', 'What is on the page?']) {
    assert.ok(page.includes('>' + label + '<'), 'Not on the page: ' + label);
    assert.ok(guide.includes('"' + label + '"'), 'Not in the guide: ' + label);
  }
  const brief = { context: 'saas', goal: 'lead', friction: 'clarity', evidence: 'none' }, first = draft(brief);
  assert.equal(first.ideas.length, 3);
  assert.ok(guide.includes('starting with "' + first.ideas[0].title + '"'));
  assert.match(draft({ ...brief, evidence: 'analytics' }).ideas[0].experiment.nextStep, /Check the cause with qualitative review/);

  const ruled = draft({ context: 'content', goal: 'lead', friction: 'effort', evidence: 'none', elements: { form: 'absent' } });
  assert.match(describeElement('form'), /form/i);
  assert.deepEqual(ruled.ideas.map(i => i.title), ['Simplify the first step']);
  assert.ok(guide.includes('one idea, "Simplify the first step"') && guide.includes(countRuledOut(ruled.brief) + ' templates were left out'));
});

test('the readiness page matches the code', () => {
  assert.ok(guide.includes(Object.values(TEMPLATES).flat().length + ' written templates'));
  assert.ok(guide.includes('Frozen as set ' + FROZEN.at(-1).number));
});
