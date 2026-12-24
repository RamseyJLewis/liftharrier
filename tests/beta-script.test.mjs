import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { approveBrief, countRuledOut, describeElement, localDraft, previewBrief } from '../demo/core.mjs';
import { TEMPLATES } from '../demo/templates.mjs';
import { buildCorpus } from '../evaluation/corpus.mjs';
import { FROZEN } from '../evaluation/frozen.mjs';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const guide = await read('docs/PRIVATE-BETA.md'), tasks = await read('docs/BETA-TESTER-TASKS.md'), page = await read('demo/index.html');
const draft = brief => localDraft(approveBrief(previewBrief(brief), true));

test('the tester tasks name real choices, and the moderator checklist gives the real results', () => {
  for (const label of ['SaaS landing page', 'Lead completion rate', 'Unclear primary call to action', 'No evidence yet', 'Analytics evidence', 'Content page', 'High interaction effort', 'What is on the page?']) {
    assert.ok(page.includes('>' + label + '<'), 'Not on the page: ' + label);
    assert.ok(tasks.includes('"' + label + '"'), 'Not in the tasks: ' + label);
  }
  const brief = { context: 'saas', goal: 'lead', friction: 'clarity', evidence: 'none' }, first = draft(brief);
  assert.equal(first.ideas.length, 3);
  assert.ok(guide.includes('starting with "' + first.ideas[0].title + '"'));
  assert.match(draft({ ...brief, evidence: 'analytics' }).ideas[0].experiment.nextStep, /Check the cause with qualitative review/);

  const ruled = draft({ context: 'content', goal: 'lead', friction: 'effort', evidence: 'none', elements: { form: 'absent' } });
  assert.match(describeElement('form'), /form/i);
  assert.deepEqual(ruled.ideas.map(i => i.title), ['Simplify the first step']);
  assert.ok(guide.includes('One idea, "Simplify the first step"') && guide.includes(countRuledOut(ruled.brief) + ' templates were left out'));
});

test('the tester tasks do not give away the answers', async () => {
  const founder = await read('docs/FOUNDER-SESSION.md');
  for (const text of [tasks, founder]) {
    for (const idea of Object.values(TEMPLATES).flat()) assert.ok(!text.includes(idea.title), idea.title);
    assert.doesNotMatch(text, /template|\bAI\b|left out|disappear|qualitative|unreviewed|predict|PRIVATE-BETA/i);
  }
  assert.doesNotMatch(tasks, /expect(?:ed)? (?:the|a|one|two|three|\d)|template|\bAI\b|left out|disappear|qualitative|unreviewed|predict|PRIVATE-BETA/i);
});

test('the readiness page matches the code', async () => {
  const scoring = await read('evaluation/review-page.html'), scoringCode = await read('evaluation/review-app.js');
  for (const label of ['Save progress file', 'Continue from a progress file']) assert.ok(scoring.includes('>' + label + '<') && guide.includes('"' + label + '"'), label);
  assert.ok(scoringCode.includes("'Progress file opened.'") && guide.includes('"Progress file opened."'));
  assert.ok(guide.includes(Object.values(TEMPLATES).flat().length + ' written templates'));
  assert.ok(guide.includes('Frozen as set ' + FROZEN.at(-1).number));
});

test('the practitioner handoff matches the frozen set and keeps the controls out of the messages', async () => {
  const handoff = await read('docs/PRACTITIONER-HANDOFF.md'), messages = handoff.split('\n').filter(line => line.startsWith('> ')).join('\n'), number = FROZEN.at(-1).number;
  assert.ok(handoff.includes('frozen set ' + number + '\n') && handoff.includes('"This is frozen set ' + number + '."') && handoff.includes('becomes frozen set ' + (number + 1)));
  assert.ok(messages.includes(Object.values(TEMPLATES).flat().length + ' invented') && messages.includes(buildCorpus('core').entries.length + ' invented'));
  assert.doesNotMatch(messages, /control|flaw|reserve|calibration|template|repository/i);
});
